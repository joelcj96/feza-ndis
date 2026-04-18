"use client";

import { motion, useReducedMotion } from "framer-motion";

const heroBlobs = [
  {
    className: "left-[-3.5rem] top-8 h-52 w-52 sm:left-[2%] sm:h-72 sm:w-72 lg:left-[6%] lg:top-10 lg:h-80 lg:w-80",
    gradientClass:
      "bg-[radial-gradient(circle_at_30%_28%,rgba(255,255,255,0.95),rgba(201,228,255,0.9)_24%,rgba(151,197,255,0.58)_48%,rgba(151,197,255,0)_74%)]",
    animate: { x: [0, 18, -8, 0], y: [0, -20, 10, 0], scale: [1, 1.04, 0.98, 1] },
    duration: 18,
  },
  {
    className: "right-[-4rem] top-4 h-64 w-64 sm:right-[0%] sm:top-10 sm:h-80 sm:w-80 lg:right-[6%] lg:h-[23rem] lg:w-[23rem]",
    gradientClass:
      "bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.92),rgba(213,246,230,0.88)_26%,rgba(162,228,201,0.48)_48%,rgba(162,228,201,0)_74%)]",
    animate: { x: [0, -16, 10, 0], y: [0, 16, -12, 0], scale: [1, 0.97, 1.05, 1] },
    duration: 21,
  },
  {
    className: "left-[46%] top-[52%] hidden h-40 w-40 md:block lg:h-48 lg:w-48",
    gradientClass:
      "bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.88),rgba(207,232,255,0.72)_28%,rgba(207,232,255,0.32)_52%,rgba(207,232,255,0)_76%)]",
    animate: { x: [0, 12, -12, 0], y: [0, 14, -10, 0], rotate: [0, 10, -8, 0] },
    duration: 24,
  },
];

export function HeroVisuals() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[34rem] bg-[radial-gradient(circle_at_14%_16%,rgba(193,224,255,0.55),transparent_24%),radial-gradient(circle_at_82%_18%,rgba(205,242,223,0.5),transparent_22%),linear-gradient(180deg,rgba(255,255,255,0.78),rgba(255,255,255,0))]" />

      {heroBlobs.map((blob) => (
        <motion.div
          key={blob.className}
          className={`absolute rounded-full border border-white/55 opacity-90 shadow-[0_30px_90px_rgba(120,166,214,0.16)] blur-[2px] ${blob.className} ${blob.gradientClass} transform-gpu [will-change:transform]`}
          animate={prefersReducedMotion ? undefined : blob.animate}
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: blob.duration, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }
          }
        />
      ))}

      <motion.div
        className="absolute right-[10%] top-8 hidden rounded-[1.75rem] border border-white/70 bg-white/36 px-5 py-4 shadow-[0_28px_70px_rgba(143,183,227,0.14)] backdrop-blur-2xl md:block"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                y: [0, -10, 0],
                rotate: [0, 2, 0],
              }
        }
        transition={prefersReducedMotion ? undefined : { duration: 14, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
      >
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-600">Calm, person-centred care</p>
        </div>
      </motion.div>

      <motion.div
        className="absolute bottom-18 left-[54%] hidden h-20 w-20 rounded-[2rem] border border-white/65 bg-[linear-gradient(145deg,rgba(255,255,255,0.42),rgba(214,239,255,0.26))] shadow-[0_24px_60px_rgba(135,176,218,0.12)] backdrop-blur-2xl lg:block"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                y: [0, 12, 0],
                rotate: [0, -8, 0],
                scale: [1, 1.04, 1],
              }
        }
        transition={prefersReducedMotion ? undefined : { duration: 16, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
      />

      <div className="absolute left-[42%] top-14 hidden h-40 w-40 rounded-full border border-white/55 bg-white/18 shadow-[0_40px_80px_rgba(148,197,255,0.14)] backdrop-blur-3xl md:block" />
    </div>
  );
}