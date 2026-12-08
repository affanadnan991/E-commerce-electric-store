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
    <footer className="relative z-30 mt-16 border-t border-white/10 bg-[#0c0c0f]">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white">
            Contact Us
          </p>
          <p className="mt-3 text-xs leading-relaxed text-gray-400">
            {brandConfig.contact.city}
            <br />
            {brandConfig.contact.supportEmail}
            <br />
            {brandConfig.contact.whatsappDisplay}
          </p>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-[38px] items-center rounded-full bg-[#d926a9] px-4 text-xs font-semibold text-white transition hover:bg-[#be1892]"
          >
            WhatsApp Support
          </a>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white">
            Shop Departments
          </p>
          <ul className="mt-3 space-y-2 text-xs text-gray-400">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/categories/${cat.slug}`}
                  className="transition hover:text-[#f472b6]"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white">
            Let Us Help
          </p>
          <ul className="mt-3 space-y-2 text-xs text-gray-400">
            <li>
              <Link href="/orders/lookup" className="transition hover:text-[#f472b6]">
                Track My Order
              </Link>
            </li>
            <li>
              <Link href="/returns" className="transition hover:text-[#f472b6]">
                Returns & Warranty Portal
              </Link>
            </li>
            <li>
              <Link href="/bundles" className="transition hover:text-[#f472b6]">
                Creator & Gaming Bundles
              </Link>
            </li>
            <li>
              <Link href="/compare" className="transition hover:text-[#f472b6]">
                Compare Gear
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white">
            Delivery & Policies
          </p>
          <p className="mt-3 text-xs leading-relaxed text-gray-400">
            {brandConfig.policies.returnSummary}
          </p>
          <p className="mt-3 text-xs text-gray-400">
            Free COD shipping above{" "}
            <span className="font-semibold text-white">
              {formatPkr(brandConfig.shipping.freeShippingThresholdPkr)}
            </span>
          </p>
          <div className="mt-4">
            <Link
              href="/admin/login"
              className="inline-flex min-h-[36px] items-center rounded-full border border-white/15 px-3.5 text-xs font-medium text-gray-300 transition hover:border-[#d926a9]/50 hover:text-white"
            >
              Staff Admin Portal
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-6 text-center">
        <p className="text-sm font-extrabold tracking-widest text-white">
          {brandConfig.name.toUpperCase()}
        </p>
        <p className="mt-1 text-[11px] text-gray-500">
          © {new Date().getFullYear()} {brandConfig.name} · {brandConfig.contact.city} ·{" "}
          {brandConfig.shipping.defaultEstimateText}
        </p>
      </div>
    </footer>
  );
}
