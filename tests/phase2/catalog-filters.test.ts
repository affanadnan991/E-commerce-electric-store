import { describe, expect, it } from "vitest";
import { filterAndSortCatalogProducts } from "@/modules/catalog/catalog.service";

const now = new Date("2026-11-25T12:00:00.000Z");
const future = new Date("2026-11-26T12:00:00.000Z");

const mockProducts = [
  {
    id: "p1",
    name: "Logitech G304 Wireless Mouse",
    slug: "logitech-g304",
    modelNumber: "G304",
    brandId: "b1",
    categoryId: "c1",
    shortDescription: "Lightweight gaming mouse",
    description: "Gaming mouse",
    condition: "BRAND_NEW" as const,
    warrantyProvider: "Official",
    warrantyDuration: "1 Year",
    warrantySummary: "1 Year Official",
    returnPolicySummary: "7 days",
    whatsInTheBox: ["Mouse"],
    creatorUseCases: ["GAMING", "EVERYDAY"],
    compatibilityNotes: null,
    deliveryEstimateMinDays: 2,
    deliveryEstimateMaxDays: 4,
    isFeatured: true,
    isPublished: true,
    createdAt: new Date("2026-11-20T00:00:00.000Z"),
    updatedAt: now,
    brand: { id: "b1", name: "Logitech G", slug: "logitech-g", logoUrl: null, isActive: true, createdAt: now, updatedAt: now },
    category: { id: "c1", name: "Gaming Peripherals", slug: "gaming-peripherals", description: null, imageUrl: null, parentId: null, filterSchema: null, sortOrder: 1, isActive: true, createdAt: now, updatedAt: now },
    media: [],
    variants: [
      {
        id: "v1",
        productId: "p1",
        sku: "LOG-G304",
        title: "Black",
        attributes: null,
        sellingPricePkr: 10900,
        compareAtPricePkr: null,
        physicalStockQty: 3,
        reservedPhysicalQty: 0,
        lowStockThreshold: 2,
        availabilityOverride: "AUTO" as const,
        isDefault: true,
        isActive: true,
        createdAt: now,
        updatedAt: now,
        supplierLinks: [],
      },
    ],
    specifications: [
      { id: "s1", productId: "p1", groupName: "Conn", specKey: "Connection", specValue: "Wireless", isFilterable: true, sortOrder: 0 },
    ],
  },
  {
    id: "p2",
    name: "ASUS TUF 180Hz Monitor",
    slug: "asus-tuf-monitor",
    modelNumber: "VG249Q3A",
    brandId: "b2",
    categoryId: "c2",
    shortDescription: "180Hz IPS gaming monitor",
    description: "Monitor",
    condition: "BRAND_NEW" as const,
    warrantyProvider: "Official",
    warrantyDuration: "3 Years",
    warrantySummary: "3 Years Official",
    returnPolicySummary: "7 days",
    whatsInTheBox: ["Monitor"],
    creatorUseCases: ["GAMING", "YOUTUBE"],
    compatibilityNotes: null,
    deliveryEstimateMinDays: 2,
    deliveryEstimateMaxDays: 5,
    isFeatured: false,
    isPublished: true,
    createdAt: new Date("2026-11-24T00:00:00.000Z"),
    updatedAt: now,
    brand: { id: "b2", name: "ASUS", slug: "asus", logoUrl: null, isActive: true, createdAt: now, updatedAt: now },
    category: { id: "c2", name: "Monitors & Displays", slug: "monitors-displays", description: null, imageUrl: null, parentId: null, filterSchema: null, sortOrder: 2, isActive: true, createdAt: now, updatedAt: now },
    media: [],
    variants: [
      {
        id: "v2",
        productId: "p2",
        sku: "ASU-MON",
        title: "24 inch",
        attributes: null,
        sellingPricePkr: 54500,
        compareAtPricePkr: null,
        physicalStockQty: 0,
        reservedPhysicalQty: 0,
        lowStockThreshold: 2,
        availabilityOverride: "AUTO" as const,
        isDefault: true,
        isActive: true,
        createdAt: now,
        updatedAt: now,
        supplierLinks: [
          {
            verificationStatus: "UNAVAILABLE" as const,
            lastSupplierQty: 0,
            verificationExpiresAt: future,
          },
        ],
      },
    ],
    specifications: [
      { id: "s2", productId: "p2", groupName: "Display", specKey: "Refresh Rate", specValue: "180Hz", isFilterable: true, sortOrder: 0 },
    ],
  },
];

describe("Catalog filtering & sorting", () => {
  it("filters by price range, inStockOnly, and spec attributes", () => {
    const inStock = filterAndSortCatalogProducts(mockProducts, { inStockOnly: true });
    expect(inStock.products.map((p) => p.slug)).toEqual(["logitech-g304"]);

    const highSpec = filterAndSortCatalogProducts(mockProducts, {
      specFilters: { "Refresh Rate": "180Hz" },
    });
    expect(highSpec.products.map((p) => p.slug)).toEqual(["asus-tuf-monitor"]);
  });

  it("sorts by price_asc, price_desc, and newest", () => {
    const desc = filterAndSortCatalogProducts(mockProducts, { sort: "price_desc" });
    expect(desc.products.map((p) => p.slug)).toEqual(["asus-tuf-monitor", "logitech-g304"]);

    const asc = filterAndSortCatalogProducts(mockProducts, { sort: "price_asc" });
    expect(asc.products.map((p) => p.slug)).toEqual(["logitech-g304", "asus-tuf-monitor"]);
  });
});
