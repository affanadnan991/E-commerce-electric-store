import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Russo_One } from "next/font/google";
import { brandConfig } from "@/config/brand.config";
import "./globals.css";

const russoOne = Russo_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const chakraPetch = Chakra_Petch({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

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
    <html
      lang="en"
      className={`dark ${russoOne.variable} ${chakraPetch.variable}`}
    >
      <body className="min-h-screen bg-[#0b0b0f] font-sans text-[#f8fafc] antialiased selection:bg-[#d9209f]/35 selection:text-white">
        {children}
      </body>
    </html>
  );
}
