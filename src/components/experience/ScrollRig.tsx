"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { scrollStore } from "@/modules/experience/scroll-store";

gsap.registerPlugin(ScrollTrigger);

interface ScrollRigProps {
  canvas: React.ReactNode;
  children: React.ReactNode;
}

export function ScrollRig({ canvas, children }: ScrollRigProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateFlags = () => {
      scrollStore.reducedMotion = mediaQuery.matches;
      scrollStore.isMobile = window.innerWidth < 768;
    };
    updateFlags();
    mediaQuery.addEventListener("change", updateFlags);
    window.addEventListener("resize", updateFlags);

    const handlePointerMove = (e: PointerEvent) => {
      if (scrollStore.reducedMotion || scrollStore.isMobile) return;
      scrollStore.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      scrollStore.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    let lenis: Lenis | null = null;
    let tickerCallback: ((time: number) => void) | null = null;

    if (!mediaQuery.matches) {
      lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
      });

      lenis.on("scroll", ScrollTrigger.update);
      tickerCallback = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);
    }

    const trigger = ScrollTrigger.create({
      trigger: containerRef.current,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        scrollStore.progress = self.progress;
      },
    });

    return () => {
      trigger.kill();
      if (tickerCallback) {
        gsap.ticker.remove(tickerCallback);
      }
      lenis?.destroy();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", updateFlags);
      mediaQuery.removeEventListener("change", updateFlags);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <div className="pointer-events-none absolute inset-0 z-0">{canvas}</div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}
