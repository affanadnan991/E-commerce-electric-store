"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, ShieldCheck, Truck } from "lucide-react";
import { motion } from "motion/react";

export function HeroSection() {
  return (
    <section
      aria-label="VoltGear PK Studio Headset Hero"
      className="relative flex min-h-[calc(100svh-5rem)] items-center px-4 py-12 sm:px-8 lg:px-12"
    >
      <div className="mx-auto grid w-full max-w-6xl items-center gap-8 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2 rounded-full border border-[#d9209f]/45 bg-[#d9209f]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#ff5fd2]"
          >
            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cash on Delivery · Nationwide Pakistan</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 font-display text-4xl uppercase leading-[1.02] tracking-tight text-[#f8fafc] sm:text-6xl lg:text-7xl"
          >
            Engineered
            <br />
            For <span className="text-[#ff5fd2]">Zero</span>
            <br />
            Latency.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 max-w-lg text-sm leading-relaxed text-[#9ca3af] sm:text-base"
          >
            Tactical headsets, studio microphones, and competitive peripherals
            tuned for Pakistani esports players and creators. Starting at{" "}
            <span className="font-semibold text-[#f8fafc]">[YOUR PRICE]</span>{" "}
            with pre-dispatch quality verification.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/products"
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#d9209f] px-7 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(217,32,159,0.32)] transition-colors hover:bg-[#b81885] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5fd2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0b0f]"
              >
                <span>Shop Audio & Gear</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </motion.div>

            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/bundles"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/15 bg-[#14141a]/80 px-6 text-sm font-semibold text-[#f8fafc] backdrop-blur-sm transition-colors hover:border-[#ff5fd2]/60 hover:text-[#ff5fd2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5fd2]"
              >
                <span>Creator Bundles</span>
              </Link>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="mt-10 flex flex-wrap items-center gap-6 border-t border-white/10 pt-5 text-xs text-[#9ca3af]"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#ff5fd2]" aria-hidden="true" />
              <span>7-Day Replacement Warranty</span>
            </span>
            <span className="inline-flex items-center gap-2 text-[#f8fafc]">
              <ArrowDown className="h-3.5 w-3.5 animate-bounce text-[#ff5fd2]" aria-hidden="true" />
              <span>Scroll to inspect hardware</span>
            </span>
          </motion.div>
        </div>

        {/* Right column intentionally reserved for the fixed 3D headphone */}
        <div className="hidden min-h-[380px] lg:col-span-5 lg:block" />
      </div>
    </section>
  );
}
