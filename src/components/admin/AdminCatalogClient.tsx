"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPkr } from "@/config/brand.config";

interface AdminCatalogClientProps {
  products: Array<{
    id: string;
    name: string;
    slug: string;
    isPublished: boolean;
    category: { name: string };
    brand: { name: string };
    variants: Array<{
      id: string;
      sku: string;
      sellingPricePkr: number;
      physicalStockQty: number;
      availability: { label: string };
    }>;
  }>;
  categories: Array<{ id: string; name: string }>;
  brands: Array<{ id: string; name: string }>;
  suppliers: Array<{ id: string; name: string }>;
  canWrite: boolean;
}

export function AdminCatalogClient({
  products,
  categories,
  brands,
  suppliers,
  canWrite,
}: AdminCatalogClientProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [brandId, setBrandId] = useState(brands[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [sellingPricePkr, setSellingPricePkr] = useState("");
  const [physicalStockQty, setPhysicalStockQty] = useState("0");
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? "");
  const [purchaseCostPkr, setPurchaseCostPkr] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  async function togglePublish(productId: string, nextPublished: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "TOGGLE_PUBLISH",
          productId,
          isPublished: nextPublished,
        }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setError(d.error ?? "Failed to update product status.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_PRODUCT",
          name,
          slug:
            slug.trim() ||
            name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, ""),
          brandId,
          categoryId,
          shortDescription,
          description: description || shortDescription,
          sku,
          variantTitle: "Standard",
          sellingPricePkr: Number(sellingPricePkr),
          physicalStockQty: Number(physicalStockQty) || 0,
          supplierId: supplierId || undefined,
          purchaseCostPkr: purchaseCostPkr ? Number(purchaseCostPkr) : undefined,
          imageUrl: imageUrl.trim() || "",
          isPublished: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not create product.");
        return;
      }
      setNotice("Product created and published.");
      setName("");
      setSlug("");
      setSku("");
      setShortDescription("");
      setDescription("");
      setSellingPricePkr("");
      setPurchaseCostPkr("");
      setImageUrl("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-brand-ink">Catalog Management</h1>
        <p className="text-xs text-brand-ink-muted">
          Manage published storefront products, variants, pricing, and supplier links.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-x-auto rounded-2xl border border-brand-border bg-brand-surface shadow-sm lg:col-span-7">
          <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
            <thead className="border-b border-white/10 bg-[#16161b] text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {products.map((p) => {
                const v = p.variants[0];
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-brand-ink">{p.name}</p>
                      <p className="text-[11px] text-brand-ink-muted">
                        {p.brand.name} · {p.category.name} · {v?.sku}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {v ? formatPkr(v.sellingPricePkr) : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {v?.availability.label ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canWrite ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => togglePublish(p.id, !p.isPublished)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                            p.isPublished
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-[#202028] text-slate-600"
                          }`}
                        >
                          {p.isPublished ? "Published" : "Draft"}
                        </button>
                      ) : (
                        <span>{p.isPublished ? "Published" : "Draft"}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {canWrite && (
          <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-5">
            <h2 className="text-sm font-bold text-brand-ink">Add New Product</h2>
            <form onSubmit={handleCreateProduct} className="mt-3 space-y-2.5 text-xs">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product Name *"
                className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="SKU (e.g. LOG-G502) *"
                  className="min-h-[40px] rounded-xl border border-brand-border px-3"
                />
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="URL slug (optional)"
                  className="min-h-[40px] rounded-xl border border-brand-border px-3"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-brand-border bg-[#131317] px-2.5"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-brand-border bg-[#131317] px-2.5"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Short summary (min 10 chars) *"
                className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
              />
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detailed description"
                className="w-full rounded-xl border border-brand-border px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  min={1}
                  value={sellingPricePkr}
                  onChange={(e) => setSellingPricePkr(e.target.value)}
                  placeholder="Selling Price (PKR) *"
                  className="min-h-[40px] rounded-xl border border-brand-border px-3"
                />
                <input
                  type="number"
                  min={0}
                  value={physicalStockQty}
                  onChange={(e) => setPhysicalStockQty(e.target.value)}
                  placeholder="Client Physical Stock"
                  className="min-h-[40px] rounded-xl border border-brand-border px-3"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-brand-border bg-[#131317] px-2.5"
                >
                  <option value="">No initial supplier</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  value={purchaseCostPkr}
                  onChange={(e) => setPurchaseCostPkr(e.target.value)}
                  placeholder="Supplier Cost (PKR)"
                  className="min-h-[40px] rounded-xl border border-brand-border px-3"
                />
              </div>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                pattern="https://res\.cloudinary\.com/.*\.(jpg|jpeg|png|webp|avif)(\?.*)?"
                title="Must be an https://res.cloudinary.com/ image URL (.jpg, .png, .webp, .avif)"
                placeholder="https://res.cloudinary.com/.../image.webp (optional)"
                className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
              />
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] w-full rounded-xl bg-brand-primary font-semibold text-white hover:bg-brand-primary-hover"
              >
                Create & Publish Product
              </button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
