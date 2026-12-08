# VoltGear PK — Store Owner & Operations Guide

Ye complete guide aapko batati hai ke **saare placeholders kaise replace karne hain**, **Cloudinary kaise setup aur use karna hai**, **naye products aur interactive images/3D models kaise add karne hain**, aur **poori website (`/admin`) ko daily kaise manage karna hai**.

---

## 1. Saare Placeholders Kaise Fill Karein

### A. Storefront Hero Price Placeholder (`[YOUR PRICE]`)
- **File:** `src/components/experience/HeroSection.tsx`
- **Kya change karna hai:** Line ~40 par `[YOUR PRICE]` ko apni actual starting price se replace karein (maslan `Rs. 4,999`).

### B. Store Contact, WhatsApp, Shipping & Policy Details
- **File:** `src/config/brand.config.ts`
- **Fields update karein:**
  - `contact.supportEmail`: apni real business email (e.g. `support@yourdomain.pk`)
  - `contact.whatsappNumber`: apna WhatsApp number bina `+` ke (e.g. `923001234567`) — ye automatically footer aur Product Detail Page ke **"Ask on WhatsApp"** button mein use hota hai
  - `contact.whatsappDisplay`: display format (e.g. `+92 300 1234567`)
  - `contact.city`: e.g. `Lahore, Pakistan`
  - `shipping.standardFeePkr`: standard delivery charges (abhi `250`)
  - `shipping.freeShippingThresholdPkr`: free shipping limit (abhi `15000`)

### C. Environment Variables (`.env`)
Deployment se pehle `.env` mein ye values set karein (`.env.example` ko reference banayein):
- `APP_URL`: aapki live HTTPS domain (e.g. `https://voltgear.pk`)
- `SESSION_SECRET`: random 32+ character key (`openssl rand -hex 32`)
- `POSTGRES_PASSWORD`: strong URL-safe alphanumeric/hex password (`openssl rand -hex 24`)
- `ONLINE_PAYMENT_ENABLED`: `"false"` (COD-only mode jab tak online gateway select na ho)
- `PAYMENT_GATEWAY_PROVIDER`: `"SAFEPAY"` (production mein `"SANDBOX"` allowed nahi)
- `PAYMENT_WEBHOOK_SECRET`: random 16+ character key (`openssl rand -hex 24`)
- `CLOUDINARY_*`: neeche Section 2 dekhein

### D. Admin Account Password
- **Local Dev Login:** `owner@voltgearpk.example` / `Admin@12345`
- **Production First-Time Seed:** `SEED_ADMIN_PASSWORD` env var (`>= 12` chars) set karke `npx prisma db seed` chalayein.

---

## 2. Cloudinary Setup & Product Images Kaise Use Karein

Aapki website **Cloudinary** ke saath already integrated hai (`src/lib/cloudinary.ts` + `/api/admin/media/sign`).

### Step 1: Cloudinary Credentials `.env` Mein Daalein
1. [Cloudinary](https://cloudinary.com/) par free account banayein.
2. Dashboard se 3 values copy karke `.env` mein add karein:
   ```env
   CLOUDINARY_CLOUD_NAME="your_cloud_name"
   CLOUDINARY_API_KEY="your_api_key"
   CLOUDINARY_API_SECRET="your_api_secret"
   ```
3. Server restart karein (`npm run dev` ya production container restart).

### Step 2: Allowed Image Rules (Security Validation)
- **Allowed formats:** `jpg`, `jpeg`, `png`, `webp`, `avif`
- **Maximum size:** `5 MB` per image
- **Trusted URL format:** Product images sirf `https://res.cloudinary.com/...` URLs honi chahiyein jo `.jpg`, `.jpeg`, `.png`, `.webp`, ya `.avif` par end hoti hon (server aur client dono par validated hai).

### Step 3: Images Upload Karne Ka Tarika
1. Cloudinary Media Library mein product photos upload karein (best size: **800×600** ya **1000×1000**, `webp` ya transparent `png` background ke sath).
2. Cloudinary se **Secure URL** (`https://res.cloudinary.com/...`) copy karein.
3. `/admin/catalog` mein ja kar product create/edit karte waqt **Primary Image URL** (aur gallery images) mein paste kar dein.

---

## 3. Products, Variants & Specs Kaise Add Karein (`/admin/catalog`)

1. `/admin/login` par sign in karein aur **Catalog** (`/admin/catalog`) tab kholein.
2. **Naya Product Add Karein:**
   - **Name & Slug:** e.g. `Logitech G Pro X Superlight` (slug: `logitech-g-pro-x-superlight`)
   - **Category & Brand:** dropdown se select karein
   - **Use Case:** `GAMING`, `YOUTUBE`, `PODCAST`, `STREAMING`, ya `EVERYDAY`
   - **Pricing:** `Selling Price (PKR)` aur optional `Compare-At Price (PKR)` (is se discount badge auto-calculate hota hai)
   - **Highlight Spec:** 1 line ki key spec jo product card par dikhti hai (e.g. `25,600 DPI · 63g Ultra-Light`)
   - **Primary Image URL:** Cloudinary `https://res.cloudinary.com/...` link
   - **Publish Toggle:** Jab ready ho to `Published` on karein
3. **Variants Add Karein (Color / Edition / Plug Type):**
   - Har product ke kam az kam 1 active **Variant** (SKU, Title, Price, Stock) hona zaroori hai taake customer `Add to Cart` kar sake.
4. **Technical Specs & In-The-Box:**
   - Specs (`DPI`, `Switch Type`, `Connection`, `Weight`) add karein — ye **Product Comparison (`/compare`)** page aur **Catalog Filters** mein automatically use hoti hain.

---

## 4. Interactive Images & 3D Experience Kaise Enhance Karein

### A. Product Detail Page (PDP) Interactive Gallery & Zoom
- Har product par **multiple gallery images** (front, side, RGB lit, box contents) add karne se customer thumbnail strip par click karke angle switch kar sakta hai aur **Zoom (`ZoomIn`)** modal mein high-res detail dekh sakta hai.
- **Best Practice:** Dark `#14141a` / `#1b1b22` cards ke liye **transparent PNG** ya **dark studio background** wali `webp` photos use karein taake white box corners na dikhein.

### B. 3D Hero & Scroll Model (`/public/models/headphone.glb`)
- Homepage par `src/components/experience/HeadphoneModel.tsx` directly `/public/models/headphone.glb` load karta hai.
- Model automatically center aur scale (`2.05` units) ho jata hai, cursor parallax karta hai, aur scroll ke saath glide/rotate karta hai.
- Agar aap future mein koi aur `.glb` model lagana chahein:
  1. Nayi `.glb` file ko `public/models/headphone.glb` par replace karein.
  2. Agar exploded view ke liye parts alag karwane hon to mesh/node names `EXPLODE_OFFSETS` (`HeadphoneModel.tsx`) mein map karein.

### C. Marketing / Bundle Visuals (`/public/images/`)
Agar aap custom bundle ya category banners lagana chahein to `public/images/` mein rakhein (transparent PNG recommended):
- `public/images/bundle-streamer.png` (`800×600`, transparent PNG)
- `public/images/bundle-esports.png` (`800×600`, transparent PNG)
- `public/images/audio-mic-showcase.png` (`900×700`, transparent PNG)

---

## 5. Poori Website Kaise Manage Karein (`/admin` Console)

| Admin Section | URL | Rozana Kya Kaam Hota Hai |
|---|---|---|
| **Overview** | `/admin` | Pending COD verifications, active procurement, ready-to-dispatch orders, aur open refunds ka quick snapshot. |
| **Orders & Procurement** | `/admin/orders` | Naye COD orders verify/confirm karein (`CONFIRM_ORDER`), supplier procurement track karein, courier + tracking number daal kar dispatch karein (`DISPATCH_ORDER`), aur delivery ke baad `MARK_DELIVERED` karein. |
| **Inventory & Suppliers** | `/admin/inventory` | Physical stock update karein, suppliers manage karein, aur supplier-verified availability/costs record karein (ye internal data customers ko kabhi nahi dikhta). |
| **Catalog** | `/admin/catalog` | Naye products, variants, prices, specs, aur Cloudinary image URLs manage karein. |
| **Returns** | `/admin/returns` | Customers ke `/returns` portal se aane wale 7-day replacement/warranty requests approve ya reject karein. |
| **Reviews** | `/admin/reviews` | Delivered orders ke verified customer reviews moderate/approve karein. |
| **Coupons & Bundles** | `/admin/marketing` | Promo codes (e.g. `CREATOR10`) aur Creator/Gaming Setup Bundles (`/bundles`) banayein. |
| **Analytics** | `/admin/analytics` | Sales, top products, aur storefront events monitor karein. |
| **Staff & Audit** | `/admin/users` | Staff accounts banayein (Order Manager, Inventory Manager) aur security audit logs check karein. |

---

## 6. Deployment Se Pehle Quick Checklist

1. `HeroSection.tsx` mein `[YOUR PRICE]` replace kar dein.
2. `src/config/brand.config.ts` mein apna real WhatsApp number aur support email update kar dein.
3. Cloudinary `.env` keys set karke demo products par real product photos laga dein.
4. Production VPS ke liye `docs/DEPLOYMENT.md` aur `deploy/nginx/voltgear.conf` follow karein (`ONLINE_PAYMENT_ENABLED="false"`, `PAYMENT_GATEWAY_PROVIDER="SAFEPAY"`).
