"use client";

import { motion, useReducedMotion } from "framer-motion";

const shapes = [
  {
    className:
      "-left-24 top-16 h-64 w-64 rounded-full bg-[radial-gradient(circle_at_center,rgba(14,108,200,0.12),rgba(14,108,200,0))] sm:h-72 sm:w-72",
    animate: { x: [0, 18, -8, 0], y: [0, -12, 8, 0] },
    duration: 30,
  },
  {
    className:
      "right-[-5rem] top-36 h-56 w-56 rounded-full bg-[radial-gradient(circle_at_center,rgba(15,95,82,0.1),rgba(15,95,82,0))] sm:h-64 sm:w-64",
    animate: { x: [0, -16, 8, 0], y: [0, 10, -8, 0] },
    duration: 34,
  },
];

export function AmbientBackground() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.28),rgba(255,255,255,0))]" />
      {shapes.map((shape) => (
        <motion.div
          key={shape.className}
          className={`absolute blur-3xl ${shape.className} transform-gpu [will-change:transform]`}
          animate={prefersReducedMotion ? undefined : shape.animate}
          transition={
            prefersReducedMotion
              ? undefined
	        : { duration: shape.duration, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }
          }
        />
      ))}
      <div className="absolute inset-x-0 top-0 h-48 bg-[linear-gradient(180deg,rgba(255,255,255,0.24),rgba(255,255,255,0))]" />
    </div>
  );
}