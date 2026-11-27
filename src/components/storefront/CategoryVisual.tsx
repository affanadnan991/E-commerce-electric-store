import Image from "next/image";
import {
  Cpu,
  Gamepad2,
  Headphones,
  Monitor,
  Video,
} from "lucide-react";

interface CategoryVisualProps {
  imageUrl?: string | null;
  alt: string;
  categorySlug: string;
  brandName?: string;
  size?: "card" | "detail";
}

function getCategoryIcon(slug: string) {
  switch (slug) {
    case "gaming-peripherals":
      return Gamepad2;
    case "audio-microphones":
      return Headphones;
    case "streaming-creator-gear":
      return Video;
    case "monitors-displays":
      return Monitor;
    default:
      return Cpu;
  }
}

export function CategoryVisual({
  imageUrl,
  alt,
  categorySlug,
  brandName,
  size = "card",
}: CategoryVisualProps) {
  if (imageUrl) {
    return (
      <Image
        src={imageUrl}
        alt={alt}
        fill
        sizes={
          size === "detail"
            ? "(max-width: 768px) 100vw, 50vw"
            : "(max-width: 640px) 50vw, 25vw"
        }
        className="object-contain p-3"
      />
    );
  }

  const Icon = getCategoryIcon(categorySlug);
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-50 to-blue-50/70 p-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80">
        <Icon className="h-6 w-6 text-brand-primary" aria-hidden="true" />
      </div>
      {brandName && (
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {brandName}
        </span>
      )}
    </div>
  );
}
