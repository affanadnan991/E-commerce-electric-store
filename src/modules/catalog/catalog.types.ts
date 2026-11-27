import { CustomerAvailabilityStatus } from "@/modules/inventory/availability";

export type ProductSortOption =
  | "featured"
  | "price_asc"
  | "price_desc"
  | "newest";

export interface ProductCardDTO {
  id: string;
  name: string;
  slug: string;
  modelNumber: string | null;
  shortDescription: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  brand: {
    id: string;
    name: string;
    slug: string;
  };
  defaultVariantId: string;
  sellingPricePkr: number;
  compareAtPricePkr: number | null;
  primaryImageUrl: string | null;
  primaryImageAlt: string;
  availabilityStatus: CustomerAvailabilityStatus;
  availabilityLabel: string;
  availabilitySource: "CLIENT_PHYSICAL" | "SUPPLIER_VERIFIED" | "PENDING_VERIFICATION" | "NONE";
  canPurchase: boolean;
  allowOnlinePrepayment: boolean;
  creatorUseCases: string[];
  warrantySummary: string | null;
  highlightSpec: string | null;
}

export interface CategorySummaryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productCount: number;
  facetKeys: string[];
}

export interface SpecFacetOption {
  specKey: string;
  values: Array<{ value: string; count: number }>;
}

export interface ProductFilterFacets {
  brands: Array<{ id: string; name: string; slug: string; count: number }>;
  categories: Array<{ id: string; name: string; slug: string; count: number }>;
  specs: SpecFacetOption[];
  minAvailablePricePkr: number;
  maxAvailablePricePkr: number;
}

export interface CatalogSearchParams {
  q?: string;
  categorySlug?: string;
  brandSlug?: string;
  useCase?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: ProductSortOption;
  specFilters?: Record<string, string>;
}

export interface ProductSearchResult {
  products: ProductCardDTO[];
  facets: ProductFilterFacets;
  didYouMean: string | null;
  totalCount: number;
}

export interface ProductDetailDTO {
  id: string;
  name: string;
  slug: string;
  modelNumber: string | null;
  shortDescription: string;
  description: string;
  condition: string;
  warrantyProvider: string | null;
  warrantyDuration: string | null;
  warrantySummary: string | null;
  returnPolicySummary: string | null;
  whatsInTheBox: string[];
  creatorUseCases: string[];
  compatibilityNotes: string | null;
  deliveryEstimateMinDays: number;
  deliveryEstimateMaxDays: number;
  category: { id: string; name: string; slug: string };
  brand: { id: string; name: string; slug: string };
  media: Array<{
    id: string;
    url: string;
    altText: string;
    mediaType: "IMAGE" | "VIDEO";
    isPrimary: boolean;
  }>;
  variants: Array<{
    id: string;
    sku: string;
    title: string;
    attributes: Record<string, string> | null;
    sellingPricePkr: number;
    compareAtPricePkr: number | null;
    isDefault: boolean;
    availabilityStatus: CustomerAvailabilityStatus;
    availabilityLabel: string;
    availabilitySource: "CLIENT_PHYSICAL" | "SUPPLIER_VERIFIED" | "PENDING_VERIFICATION" | "NONE";
    canPurchase: boolean;
    allowOnlinePrepayment: boolean;
    availablePhysicalQty: number;
  }>;
  specGroups: Array<{
    groupName: string;
    items: Array<{ specKey: string; specValue: string }>;
  }>;
  relatedAccessories: ProductCardDTO[];
}
