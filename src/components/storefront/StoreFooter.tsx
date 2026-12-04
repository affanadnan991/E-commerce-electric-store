import Link from "next/link";
import { brandConfig, formatPkr } from "@/config/brand.config";
import { CategorySummaryDTO } from "@/modules/catalog/catalog.types";

interface StoreFooterProps {
  categories: CategorySummaryDTO[];
}

export function StoreFooter({ categories }: StoreFooterProps) {
  const whatsappUrl = `https://wa.me/${brandConfig.contact.whatsappNumber}?text=${encodeURIComponent(
    `Assalam-o-Alaikum ${brandConfig.name}, I need help choosing a product.`
  )}`;

  return (
    <footer className="mt-14 border-t border-brand-border bg-brand-surface">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <p className="text-base font-bold text-brand-ink">{brandConfig.name}</p>
          <p className="mt-2 text-xs leading-relaxed text-brand-ink-muted">
            {brandConfig.shortDescription}
          </p>
          <p className="mt-3 text-xs text-brand-ink-muted">
            Free delivery on orders above{" "}
            <span className="font-semibold text-brand-ink">
              {formatPkr(brandConfig.shipping.freeShippingThresholdPkr)}
            </span>
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink">
            Shop Departments
          </p>
          <ul className="mt-3 space-y-2 text-xs text-brand-ink-muted">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/categories/${cat.slug}`}
                  className="hover:text-brand-primary"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink">
            Customer Support & Policies
          </p>
          <p className="mt-3 text-xs leading-relaxed text-brand-ink-muted">
            {brandConfig.policies.returnSummary}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              WhatsApp Support
            </a>
            <Link
              href="/orders/lookup"
              className="inline-flex min-h-[40px] items-center rounded-xl border border-brand-border px-4 text-xs font-medium text-brand-ink hover:bg-slate-50"
            >
              Track Order
            </Link>
            <Link
              href="/returns"
              className="inline-flex min-h-[40px] items-center rounded-xl border border-brand-border px-4 text-xs font-medium text-brand-ink hover:bg-slate-50"
            >
              Returns & Warranty
            </Link>
            <Link
              href="/bundles"
              className="inline-flex min-h-[40px] items-center rounded-xl border border-brand-border px-4 text-xs font-medium text-brand-ink hover:bg-slate-50"
            >
              Setup Bundles
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex min-h-[40px] items-center rounded-xl border border-brand-border px-4 text-xs font-medium text-brand-ink hover:bg-slate-50"
            >
              Admin Portal
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 py-4 text-center text-[11px] text-brand-ink-muted">
        © {new Date().getFullYear()} {brandConfig.name} · {brandConfig.contact.city} ·{" "}
        {brandConfig.shipping.defaultEstimateText}
      </div>
    </footer>
  );
}
