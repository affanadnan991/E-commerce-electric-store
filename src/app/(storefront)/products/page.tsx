import {
  getActiveCategories,
  searchCatalogProducts,
} from "@/modules/catalog/catalog.service";
import { ProductSortOption } from "@/modules/catalog/catalog.types";
import { ProductsFilterShell } from "@/components/storefront/ProductsFilterShell";

export const dynamic = "force-dynamic";

interface ProductsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const sp = await searchParams;
  const q = getSingleParam(sp.q);
  const categorySlug = getSingleParam(sp.category);
  const brandSlug = getSingleParam(sp.brand);
  const useCase = getSingleParam(sp.useCase);
  const minPriceRaw = getSingleParam(sp.minPrice);
  const maxPriceRaw = getSingleParam(sp.maxPrice);
  const inStockOnly = getSingleParam(sp.inStock) === "1";
  const sortRaw = getSingleParam(sp.sort);
  const sort: ProductSortOption =
    sortRaw === "price_asc" || sortRaw === "price_desc" || sortRaw === "newest"
      ? sortRaw
      : "featured";

  const specFilters: Record<string, string> = {};
  for (const [key, value] of Object.entries(sp)) {
    if (key.startsWith("spec_") && typeof value === "string" && value) {
      specFilters[key.slice(5)] = value;
    }
  }

  const minPrice = minPriceRaw ? Number(minPriceRaw) : undefined;
  const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : undefined;

  const [result, categories] = await Promise.all([
    searchCatalogProducts({
      q,
      categorySlug,
      brandSlug,
      useCase,
      minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
      inStockOnly,
      sort,
      specFilters,
    }),
    getActiveCategories(),
  ]);

  const heading = q
    ? `Search results for "${q}"`
    : useCase
      ? `${useCase.charAt(0) + useCase.slice(1).toLowerCase()} Gear`
      : "All Gaming & Consumer Tech Gear";

  return (
    <ProductsFilterShell
      title={heading}
      products={result.products}
      facets={result.facets}
      didYouMean={result.didYouMean}
      categories={categories}
      activeFilters={{
        q,
        categorySlug,
        brandSlug,
        useCase,
        minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
        maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
        inStockOnly,
        sort,
        specFilters,
      }}
    />
  );
}
