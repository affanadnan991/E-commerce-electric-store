import {
  PrismaClient,
  RoleCode,
  ProductCondition,
  SupplierVerificationStatus,
} from "@prisma/client";
import {
  PERMISSION_DEFINITIONS,
  ROLE_PERMISSIONS,
} from "../src/modules/rbac/permissions";
import { hashPassword } from "../src/modules/auth/password";

const prisma = new PrismaClient();

async function seedRolesAndPermissions() {
  for (const def of PERMISSION_DEFINITIONS) {
    await prisma.permission.upsert({
      where: { key: def.key },
      update: { module: def.module, description: def.description },
      create: {
        key: def.key,
        module: def.module,
        description: def.description,
      },
    });
  }

  const allPermissions = await prisma.permission.findMany();
  const permIdByKey = new Map(allPermissions.map((p) => [p.key, p.id]));

  const roleMetadata: Record<RoleCode, { name: string; description: string }> = {
    OWNER: {
      name: "Store Owner",
      description: "Full administrative access across catalog, procurement, financials, and RBAC.",
    },
    ORDER_MANAGER: {
      name: "Order Manager",
      description: "Handles COD verification, order confirmations, dispatches, and refund requests.",
    },
    INVENTORY_MANAGER: {
      name: "Procurement & Inventory Manager",
      description: "Manages suppliers, manual stock/cost verification, procurement, and QA inspection.",
    },
    CATALOG_MANAGER: {
      name: "Catalog Manager",
      description: "Manages products, variants, technical specs, categories, and media.",
    },
  };

  for (const code of Object.keys(ROLE_PERMISSIONS) as RoleCode[]) {
    const meta = roleMetadata[code];
    const role = await prisma.role.upsert({
      where: { code },
      update: { name: meta.name, description: meta.description },
      create: {
        code,
        name: meta.name,
        description: meta.description,
        isSystem: true,
      },
    });

    const desiredKeys = ROLE_PERMISSIONS[code];
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: desiredKeys.map((key) => ({
        roleId: role.id,
        permissionId: permIdByKey.get(key)!,
      })),
    });
  }
}

async function seedUsers() {
  const isProd = process.env.NODE_ENV === "production";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (isProd && (!adminPassword || adminPassword.length < 12)) {
    throw new Error(
      "In production, SEED_ADMIN_PASSWORD (>= 12 chars) must be explicitly set to seed the initial owner account."
    );
  }

  const effectivePassword = adminPassword || "DevOnly!ChangeMe2026";
  const passwordHash = await hashPassword(effectivePassword);
  const roles = await prisma.role.findMany();
  const roleIdByCode = new Map(roles.map((r) => [r.code, r.id]));

  if (isProd) {
    const existingOwner = await prisma.user.findFirst({
      where: { role: { code: "OWNER" } },
    });
    if (!existingOwner) {
      await prisma.user.create({
        data: {
          email: process.env.SEED_OWNER_EMAIL || "owner@voltgearpk.example",
          name: "Store Owner",
          phone: "03000000000",
          passwordHash,
          roleId: roleIdByCode.get("OWNER")!,
          isActive: true,
        },
      });
    }
    return;
  }

  const staffUsers: Array<{
    email: string;
    name: string;
    phone: string;
    roleCode: RoleCode;
  }> = [
      {
        email: "owner@voltgearpk.example",
        name: "Store Owner",
        phone: "03163391556",
        roleCode: "OWNER",
      },
      {
        email: "orders@voltgearpk.example",
        name: "Ayesha Order Manager",
        phone: "03002223344",
        roleCode: "ORDER_MANAGER",
      },
      {
        email: "inventory@voltgearpk.example",
        name: "Bilal Procurement Manager",
        phone: "03003334455",
        roleCode: "INVENTORY_MANAGER",
      },
      {
        email: "catalog@voltgearpk.example",
        name: "Sara Catalog Manager",
        phone: "03004445566",
        roleCode: "CATALOG_MANAGER",
      },
    ];

  for (const u of staffUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, roleId: roleIdByCode.get(u.roleCode)! },
      create: {
        email: u.email,
        name: u.name,
        phone: u.phone,
        passwordHash,
        roleId: roleIdByCode.get(u.roleCode)!,
        isActive: true,
      },
    });
  }
}

async function seedCatalogAndSuppliers() {
  const categories = [
    {
      name: "Gaming Peripherals",
      slug: "gaming-peripherals",
      description: "Mechanical keyboards, lightweight gaming mice, controllers, and mousepads.",
      sortOrder: 1,
      filterSchema: { facets: ["Connection", "Switch Type", "DPI"] },
    },
    {
      name: "Audio & Microphones",
      slug: "audio-microphones",
      description: "USB/XLR studio microphones, gaming headsets, and IEMs for gamers & creators.",
      sortOrder: 2,
      filterSchema: { facets: ["Type", "Connectivity", "Polar Pattern"] },
    },
    {
      name: "Streaming & Creator Gear",
      slug: "streaming-creator-gear",
      description: "Webcams, capture cards, key lights, and boom arms for YouTube & streaming setups.",
      sortOrder: 3,
      filterSchema: { facets: ["Resolution", "Mount Type", "Compatibility"] },
    },
    {
      name: "Monitors & Displays",
      slug: "monitors-displays",
      description: "High-refresh gaming and color-accurate creator monitors.",
      sortOrder: 4,
      filterSchema: { facets: ["Size", "Resolution", "Refresh Rate", "Panel"] },
    },
    {
      name: "Everyday Tech & Accessories",
      slug: "everyday-tech",
      description: "GaN fast chargers, USB-C hubs, power banks, and SSD enclosures.",
      sortOrder: 5,
      filterSchema: { facets: ["Compatibility", "Wattage", "Interface"] },
    },
  ];

  const categoryBySlug = new Map<string, string>();
  for (const c of categories) {
    const record = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, filterSchema: c.filterSchema, sortOrder: c.sortOrder },
      create: c,
    });
    categoryBySlug.set(c.slug, record.id);
  }

  const brandNames = ["Logitech G", "FIFINE", "Keychron", "HyperX", "Anker", "ASUS"];
  const brandByName = new Map<string, string>();
  for (const name of brandNames) {
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    const brand = await prisma.brand.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
    });
    brandByName.set(name, brand.id);
  }

  const supplierLahore = await prisma.supplier.upsert({
    where: { id: "seed-supplier-hafeez" },
    update: {},
    create: {
      id: "seed-supplier-hafeez",
      name: "Hafeez Tech Distribution",
      contactName: "Usman Tariq",
      phone: "03214567890",
      whatsapp: "923214567890",
      city: "Lahore",
      leadTimeMinDays: 1,
      leadTimeMaxDays: 2,
      reliabilityNotes: "Primary distributor for gaming peripherals and creator microphones.",
    },
  });

  const supplierKarachi = await prisma.supplier.upsert({
    where: { id: "seed-supplier-techno" },
    update: {},
    create: {
      id: "seed-supplier-techno",
      name: "TechnoCity Wholesale",
      contactName: "Kamran Siddiqui",
      phone: "03339876543",
      whatsapp: "923339876543",
      city: "Karachi",
      leadTimeMinDays: 2,
      leadTimeMaxDays: 4,
      reliabilityNotes: "Monitors, capture cards, and Anker charging accessories.",
    },
  });

  const now = new Date();
  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const expired2HoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

  const productsData = [
    {
      name: "Logitech G304 Lightspeed Wireless Gaming Mouse",
      slug: "logitech-g304-lightspeed-wireless-mouse",
      modelNumber: "910-005283",
      brand: "Logitech G",
      categorySlug: "gaming-peripherals",
      shortDescription: "12,000 DPI HERO sensor wireless gaming mouse with 250-hour battery life.",
      description:
        "Built for competitive gaming and everyday precision with ultra-low 1ms Lightspeed wireless latency and lightweight 99g design.",
      condition: ProductCondition.BRAND_NEW,
      warrantyProvider: "Official Distributor Warranty",
      warrantyDuration: "1 Year",
      whatsInTheBox: ["Logitech G304 Mouse", "Lightspeed USB Receiver", "Receiver Extender Cable", "1x AA Battery", "User Documentation"],
      creatorUseCases: ["GAMING", "EVERYDAY"],
      compatibilityNotes: "Windows 7+, macOS 10.13+, ChromeOS via USB-A receiver.",
      isFeatured: true,
      variant: {
        sku: "LOG-G304-BLK",
        title: "Matte Black",
        sellingPricePkr: 10900,
        compareAtPricePkr: 12500,
        physicalStockQty: 4, // Client physical stock available
      },
      supplierLink: {
        supplierId: supplierLahore.id,
        purchaseCostPkr: 8400,
        lastSupplierQty: 15,
        status: SupplierVerificationStatus.CONFIRMED,
        verifiedAt: now,
        expiresAt: in24Hours,
      },
      specs: [
        { groupName: "Sensor", specKey: "DPI", specValue: "200 - 12,000 DPI (HERO)", isFilterable: true },
        { groupName: "Connectivity", specKey: "Connection", specValue: "Lightspeed 2.4GHz Wireless", isFilterable: true },
        { groupName: "Physical", specKey: "Weight", specValue: "99g (with AA battery)", isFilterable: false },
      ],
    },
    {
      name: "FIFINE AM8 Dynamic USB/XLR Podcast & Streaming Microphone",
      slug: "fifine-am8-dynamic-usb-xlr-microphone",
      modelNumber: "AM8-BLK",
      brand: "FIFINE",
      categorySlug: "audio-microphones",
      shortDescription: "Cardioid dynamic mic with USB-C & XLR outputs, tap-to-mute, and headphone monitoring.",
      description:
        "Ideal for YouTubers, podcasters, and streamers recording in untreated rooms. Dynamic capsule rejects background fan and keyboard noise.",
      condition: ProductCondition.BRAND_NEW,
      warrantyProvider: "Seller Verified Warranty",
      warrantyDuration: "6 Months",
      whatsInTheBox: ["FIFINE AM8 Microphone", "Desk Stand Base", "USB-C to USB-A Cable (2m)", "User Manual"],
      creatorUseCases: ["YOUTUBE", "PODCAST", "STREAMING"],
      compatibilityNotes: "Plug-and-play USB-C on Windows, macOS, PS4/PS5, and USB-C phones. XLR requires audio interface.",
      isFeatured: true,
      variant: {
        sku: "FIF-AM8-BLK",
        title: "Black (USB-C + XLR)",
        sellingPricePkr: 16500,
        compareAtPricePkr: 18500,
        physicalStockQty: 0, // Supplier-verified stock (Order-based procurement)
      },
      supplierLink: {
        supplierId: supplierLahore.id,
        purchaseCostPkr: 12800,
        lastSupplierQty: 8,
        status: SupplierVerificationStatus.CONFIRMED,
        verifiedAt: now,
        expiresAt: in24Hours,
      },
      specs: [
        { groupName: "Audio", specKey: "Type", specValue: "Dynamic Cardioid", isFilterable: true },
        { groupName: "Connectivity", specKey: "Connectivity", specValue: "USB-C & XLR", isFilterable: true },
        { groupName: "Audio", specKey: "Polar Pattern", specValue: "Cardioid", isFilterable: true },
      ],
    },
    {
      name: "Keychron K2 V2 Hot-Swappable Wireless Mechanical Keyboard",
      slug: "keychron-k2-v2-hotswap-mechanical-keyboard",
      modelNumber: "K2-C3",
      brand: "Keychron",
      categorySlug: "gaming-peripherals",
      shortDescription: "75% compact wireless mechanical keyboard with Gateron Red switches and Mac/Windows layout.",
      description:
        "Dual-mode Bluetooth 5.1 and USB-C wired mechanical keyboard built for coding, productivity, and gaming.",
      condition: ProductCondition.BRAND_NEW,
      warrantyProvider: "Seller Verified Warranty",
      warrantyDuration: "1 Year",
      whatsInTheBox: ["Keychron K2 V2 Keyboard", "USB-C Braided Cable", "Keycap Puller", "Extra Mac/Win Keycaps"],
      creatorUseCases: ["GAMING", "EVERYDAY"],
      compatibilityNotes: "Supports up to 3 Bluetooth devices plus USB-C wired mode for Windows, macOS, Linux, and iOS/Android.",
      isFeatured: true,
      variant: {
        sku: "KEY-K2V2-RED",
        title: "Gateron Red / White Backlight",
        sellingPricePkr: 24500,
        compareAtPricePkr: null,
        physicalStockQty: 0,
      },
      supplierLink: {
        supplierId: supplierLahore.id,
        purchaseCostPkr: 19800,
        lastSupplierQty: 5,
        status: SupplierVerificationStatus.EXPIRED, // Demonstrates Availability Pending
        verifiedAt: expired2HoursAgo,
        expiresAt: expired2HoursAgo,
      },
      specs: [
        { groupName: "Typing", specKey: "Switch Type", specValue: "Gateron G Pro Red (Hot-Swap)", isFilterable: true },
        { groupName: "Connectivity", specKey: "Connection", specValue: "Bluetooth 5.1 + USB-C Wired", isFilterable: true },
        { groupName: "Layout", specKey: "Form Factor", specValue: "75% (84 Keys)", isFilterable: false },
      ],
    },
    {
      name: "HyperX Cloud III Wired Gaming Headset",
      slug: "hyperx-cloud-iii-wired-gaming-headset",
      modelNumber: "727A8AA",
      brand: "HyperX",
      categorySlug: "audio-microphones",
      shortDescription: "53mm angled drivers with ultra-clear detachable mic and memory foam ear cushions.",
      description:
        "Engineered for long gaming sessions and crystal-clear Discord/stream voice comms with USB-C, USB-A, and 3.5mm compatibility.",
      condition: ProductCondition.BRAND_NEW,
      warrantyProvider: "Official Brand Warranty",
      warrantyDuration: "2 Years",
      whatsInTheBox: ["HyperX Cloud III Headset", "Detachable Microphone", "USB-C to USB-A Dongle", "Quick Start Guide"],
      creatorUseCases: ["GAMING", "STREAMING"],
      compatibilityNotes: "PC, PS5, Xbox, Nintendo Switch, and mobile via 3.5mm or USB-C.",
      isFeatured: false,
      variant: {
        sku: "HYP-CLD3-BLK",
        title: "Black / Red",
        sellingPricePkr: 26900,
        compareAtPricePkr: 29500,
        physicalStockQty: 2,
      },
      supplierLink: {
        supplierId: supplierKarachi.id,
        purchaseCostPkr: 21500,
        lastSupplierQty: 6,
        status: SupplierVerificationStatus.CONFIRMED,
        verifiedAt: now,
        expiresAt: in24Hours,
      },
      specs: [
        { groupName: "Audio", specKey: "Type", specValue: "Over-Ear Closed Back", isFilterable: true },
        { groupName: "Connectivity", specKey: "Connectivity", specValue: "3.5mm / USB-C / USB-A", isFilterable: true },
        { groupName: "Drivers", specKey: "Driver Size", specValue: "53mm Angled Dynamic", isFilterable: false },
      ],
    },
    {
      name: "Anker 735 Nano II 65W 3-Port GaN Fast Charger",
      slug: "anker-735-nano-ii-65w-gan-charger",
      modelNumber: "A2667",
      brand: "Anker",
      categorySlug: "everyday-tech",
      shortDescription: "Compact 65W GaN II charger with 2x USB-C and 1x USB-A for laptops, tablets, and phones.",
      description:
        "Power a MacBook/Ultrabook, smartphone, and wireless earbuds simultaneously from a single pocket-sized GaN charger.",
      condition: ProductCondition.BRAND_NEW,
      warrantyProvider: "Official Anker PK Warranty",
      warrantyDuration: "18 Months",
      whatsInTheBox: ["Anker 735 65W Charger", "Welcome Guide"],
      creatorUseCases: ["EVERYDAY", "YOUTUBE"],
      compatibilityNotes: "USB-PD & PPS compatible with iPhone, Samsung Galaxy, iPad, MacBook Air/Pro, and USB-C laptops.",
      isFeatured: true,
      variant: {
        sku: "ANK-735-65W",
        title: "65W Black (UK/PK Plug)",
        sellingPricePkr: 11200,
        compareAtPricePkr: 12900,
        physicalStockQty: 6,
      },
      supplierLink: {
        supplierId: supplierKarachi.id,
        purchaseCostPkr: 8700,
        lastSupplierQty: 20,
        status: SupplierVerificationStatus.CONFIRMED,
        verifiedAt: now,
        expiresAt: in24Hours,
      },
      specs: [
        { groupName: "Power", specKey: "Wattage", specValue: "65W Max (GaN II)", isFilterable: true },
        { groupName: "Ports", specKey: "Interface", specValue: "2x USB-C, 1x USB-A", isFilterable: true },
      ],
    },
    {
      name: "ASUS TUF Gaming VG249Q3A 24-Inch 180Hz IPS Monitor",
      slug: "asus-tuf-vg249q3a-24-180hz-ips-monitor",
      modelNumber: "VG249Q3A",
      brand: "ASUS",
      categorySlug: "monitors-displays",
      shortDescription: "23.8-inch Full HD Fast IPS gaming monitor with 180Hz refresh rate and 1ms GTG.",
      description:
        "Crisp Fast IPS colors for content editing paired with 180Hz Extreme Low Motion Blur for competitive esports.",
      condition: ProductCondition.BRAND_NEW,
      warrantyProvider: "Official Distributor Warranty",
      warrantyDuration: "3 Years",
      whatsInTheBox: ["ASUS VG249Q3A Monitor", "DisplayPort Cable", "Power Cord", "Warranty Card"],
      creatorUseCases: ["GAMING", "STREAMING", "YOUTUBE"],
      compatibilityNotes: "1x DisplayPort 1.2, 2x HDMI 2.0, 3.5mm Earphone Jack.",
      isFeatured: false,
      variant: {
        sku: "ASU-VG249Q3A",
        title: "24\" FHD 180Hz",
        sellingPricePkr: 54500,
        compareAtPricePkr: 58000,
        physicalStockQty: 0,
      },
      supplierLink: {
        supplierId: supplierKarachi.id,
        purchaseCostPkr: 47000,
        lastSupplierQty: 0,
        status: SupplierVerificationStatus.UNAVAILABLE, // Demonstrates Out of Stock
        verifiedAt: now,
        expiresAt: in24Hours,
      },
      specs: [
        { groupName: "Display", specKey: "Size", specValue: "23.8 Inch", isFilterable: true },
        { groupName: "Display", specKey: "Resolution", specValue: "1920x1080 (FHD)", isFilterable: true },
        { groupName: "Display", specKey: "Refresh Rate", specValue: "180Hz", isFilterable: true },
        { groupName: "Display", specKey: "Panel", specValue: "Fast IPS", isFilterable: true },
      ],
    },
  ];

  for (const p of productsData) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        shortDescription: p.shortDescription,
        description: p.description,
        isFeatured: p.isFeatured,
        isPublished: true,
      },
      create: {
        name: p.name,
        slug: p.slug,
        modelNumber: p.modelNumber,
        brandId: brandByName.get(p.brand)!,
        categoryId: categoryBySlug.get(p.categorySlug)!,
        shortDescription: p.shortDescription,
        description: p.description,
        condition: p.condition,
        warrantyProvider: p.warrantyProvider,
        warrantyDuration: p.warrantyDuration,
        warrantySummary: `${p.warrantyDuration} ${p.warrantyProvider}`,
        returnPolicySummary: "7-day replacement for manufacturing defects or wrong item received.",
        whatsInTheBox: p.whatsInTheBox,
        creatorUseCases: p.creatorUseCases,
        compatibilityNotes: p.compatibilityNotes,
        isFeatured: p.isFeatured,
        isPublished: true,
      },
    });

    const variant = await prisma.productVariant.upsert({
      where: { sku: p.variant.sku },
      update: {
        sellingPricePkr: p.variant.sellingPricePkr,
        compareAtPricePkr: p.variant.compareAtPricePkr,
        physicalStockQty: p.variant.physicalStockQty,
      },
      create: {
        productId: product.id,
        sku: p.variant.sku,
        title: p.variant.title,
        sellingPricePkr: p.variant.sellingPricePkr,
        compareAtPricePkr: p.variant.compareAtPricePkr,
        physicalStockQty: p.variant.physicalStockQty,
        isDefault: true,
        isActive: true,
      },
    });

    await prisma.productSupplier.upsert({
      where: {
        variantId_supplierId: {
          variantId: variant.id,
          supplierId: p.supplierLink.supplierId,
        },
      },
      update: {
        purchaseCostPkr: p.supplierLink.purchaseCostPkr,
        lastVerifiedCostPkr: p.supplierLink.purchaseCostPkr,
        lastSupplierQty: p.supplierLink.lastSupplierQty,
        verificationStatus: p.supplierLink.status,
        lastVerifiedAt: p.supplierLink.verifiedAt,
        verificationExpiresAt: p.supplierLink.expiresAt,
      },
      create: {
        variantId: variant.id,
        supplierId: p.supplierLink.supplierId,
        isPrimary: true,
        purchaseCostPkr: p.supplierLink.purchaseCostPkr,
        lastVerifiedCostPkr: p.supplierLink.purchaseCostPkr,
        lastSupplierQty: p.supplierLink.lastSupplierQty,
        verificationStatus: p.supplierLink.status,
        lastVerifiedAt: p.supplierLink.verifiedAt,
        verificationExpiresAt: p.supplierLink.expiresAt,
      },
    });

    await prisma.productSpecification.deleteMany({ where: { productId: product.id } });
    await prisma.productSpecification.createMany({
      data: p.specs.map((s, idx) => ({
        productId: product.id,
        groupName: s.groupName,
        specKey: s.specKey,
        specValue: s.specValue,
        isFilterable: s.isFilterable,
        sortOrder: idx,
      })),
    });
  }
}

async function seedP1Modules() {
  await prisma.coupon.upsert({
    where: { code: "CREATOR10" },
    update: {},
    create: {
      code: "CREATOR10",
      description: "10% off creator & gaming gear (up to Rs. 2,500)",
      discountType: "PERCENTAGE",
      discountValue: 10,
      maxDiscountPkr: 2500,
      minOrderSubtotalPkr: 5000,
      usageLimit: 500,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "WELCOME500" },
    update: {},
    create: {
      code: "WELCOME500",
      description: "Flat Rs. 500 off orders above Rs. 8,000",
      discountType: "FIXED_PKR",
      discountValue: 500,
      minOrderSubtotalPkr: 8000,
      usageLimit: 1000,
      isActive: true,
    },
  });

  const micVariant = await prisma.productVariant.findUnique({ where: { sku: "FIF-AM8-BLK" } });
  const headsetVariant = await prisma.productVariant.findUnique({ where: { sku: "HYP-CLD3-BLK" } });
  const mouseVariant = await prisma.productVariant.findUnique({ where: { sku: "LOG-G304-BLK" } });
  const chargerVariant = await prisma.productVariant.findUnique({ where: { sku: "ANK-735-65W" } });

  if (micVariant && chargerVariant) {
    const creatorBundle = await prisma.productBundle.upsert({
      where: { slug: "youtube-podcast-starter-kit" },
      update: {},
      create: {
        name: "YouTube & Podcast Starter Kit",
        slug: "youtube-podcast-starter-kit",
        useCase: "YOUTUBE",
        description:
          "Dynamic USB-C/XLR microphone paired with a 65W GaN multi-port fast charger for mobile & desktop creator rigs.",
        bundlePricePkr: 25500,
        isPublished: true,
      },
    });
    await prisma.productBundleItem.deleteMany({ where: { bundleId: creatorBundle.id } });
    await prisma.productBundleItem.createMany({
      data: [
        { bundleId: creatorBundle.id, variantId: micVariant.id, quantity: 1 },
        { bundleId: creatorBundle.id, variantId: chargerVariant.id, quantity: 1 },
      ],
    });
  }

  if (mouseVariant && headsetVariant) {
    const gamingBundle = await prisma.productBundle.upsert({
      where: { slug: "pro-esports-audio-mouse-combo" },
      update: {},
      create: {
        name: "Competitive Gaming Audio & Mouse Combo",
        slug: "pro-esports-audio-mouse-combo",
        useCase: "GAMING",
        description:
          "1ms Lightspeed wireless mouse paired with HyperX Cloud III headset for tournament-ready comms and tracking.",
        bundlePricePkr: 35500,
        isPublished: true,
      },
    });
    await prisma.productBundleItem.deleteMany({ where: { bundleId: gamingBundle.id } });
    await prisma.productBundleItem.createMany({
      data: [
        { bundleId: gamingBundle.id, variantId: mouseVariant.id, quantity: 1 },
        { bundleId: gamingBundle.id, variantId: headsetVariant.id, quantity: 1 },
      ],
    });
  }
}

async function main() {
  await seedRolesAndPermissions();
  await seedUsers();

  const allowDemoSeed =
    process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_SEED === "true";

  if (allowDemoSeed) {
    await seedCatalogAndSuppliers();
    await seedP1Modules();
  } else {
    console.log("Production mode: skipping demo catalog/coupon seed (set ALLOW_DEMO_SEED=true only if intended).");
  }

  console.log("Database seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
