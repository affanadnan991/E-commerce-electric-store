import { getActiveCategories } from "@/modules/catalog/catalog.service";
import { CompareFloatingBar } from "@/components/storefront/CompareFloatingBar";
import { StoreFooter } from "@/components/storefront/StoreFooter";
import { StoreHeader } from "@/components/storefront/StoreHeader";

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const categories = await getActiveCategories().catch(() => []);

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface-muted">
      <StoreHeader categories={categories} />
      <main className="flex-1">{children}</main>
      <CompareFloatingBar />
      <StoreFooter categories={categories} />
    </div>
  );
}
