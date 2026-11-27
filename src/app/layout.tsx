import type { Metadata, Viewport } from "next";
import { brandConfig } from "@/config/brand.config";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${brandConfig.name} — Gaming Gear & Consumer Electronics Pakistan`,
    template: `%s | ${brandConfig.name}`,
  },
  description: brandConfig.shortDescription,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: brandConfig.theme.primary,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
