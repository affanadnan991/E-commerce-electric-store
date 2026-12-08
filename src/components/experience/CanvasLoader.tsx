"use client";

import dynamic from "next/dynamic";

const ExperienceCanvas = dynamic(
  () => import("@/components/experience/ExperienceCanvas"),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="vg-hero-glow pointer-events-none fixed inset-0 z-0"
      />
    ),
  }
);

export function CanvasLoader({ hasGlbModel }: { hasGlbModel: boolean }) {
  return <ExperienceCanvas hasGlbModel={hasGlbModel} />;
}
