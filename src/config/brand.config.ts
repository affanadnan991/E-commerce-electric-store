export const brandConfig = {
  name: "VoltGear PK",
  tagline: "The right tech gear for gamers, creators & everyday users.",
  shortDescription:
    "Authentic gaming peripherals, creator gear, and everyday electronics across Pakistan with verified warranty and nationwide delivery.",
  currency: {
    code: "PKR",
    symbol: "Rs.",
    locale: "en-PK",
  },
  contact: {
    supportEmail: "support@voltgearpk.example",
    whatsappNumber: "923001234567", // E.164 without '+' for wa.me links
    whatsappDisplay: "+92 300 1234567",
    city: "Lahore, Pakistan",
  },
  shipping: {
    standardFeePkr: 250,
    freeShippingThresholdPkr: 15000,
    defaultEstimateText: "2–5 working days nationwide",
  },
  policies: {
    returnWindowDays: 7,
    returnSummary: "7-day replacement/return on defective or wrong items with original packaging.",
    codVerificationThresholdPkr: 25000,
  },
  theme: {
    primary: "#d926a9",
    primaryHover: "#be1892",
    accent: "#7c3aed",
    surface: "#1b1b21",
    surfaceMuted: "#111115",
    ink: "#f8fafc",
    inkMuted: "#9ca3af",
    border: "#2a2a35",
  },
} as const;

export function formatPkr(amount: number): string {
  return `${brandConfig.currency.symbol} ${amount.toLocaleString(brandConfig.currency.locale)}`;
}
