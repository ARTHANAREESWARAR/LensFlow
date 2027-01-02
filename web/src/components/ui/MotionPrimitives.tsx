"use client";

import React, { useRef, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";

export const CINEMA_EASE = [0.22, 1, 0.36, 1] as const;

/** Ultra-thin glowing scroll progress rail pinned to the top of the viewport. */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[150] h-[3px] origin-left bg-gradient-to-r from-amber-400 via-indigo-400 to-emerald-400 shadow-[0_0_12px_rgba(251,191,36,0.65)]"
    />
  );
}

/**
 * Cursor-tracking spotlight card with subtle 3D perspective tilt.
 * Gives every memory showcase card a flagship Apple / Linear tactile sheen.
 */
export function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(251, 191, 36, 0.14)",
  tilt = true,
}: {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  tilt?: boolean;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState({ x: 50, y: 50, active: false });
  const [rotate, setRotate] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    setPos({ x: px * 100, y: py * 100, active: true });
    if (tilt) {
      setRotate({
        rx: (0.5 - py) * 5,
        ry: (px - 0.5) * 5,
      });
    }
  };

  const handleLeave = () => {
    setPos((p) => ({ ...p, active: false }));
    setRotate({ rx: 0, ry: 0 });
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      animate={{
        rotateX: rotate.rx,
        rotateY: rotate.ry,
      }}
      transition={{ type: "spring", stiffness: 260, damping: 24, mass: 0.6 }}
      style={{ transformStyle: "preserve-3d", perspective: 1100 }}
      className={`relative overflow-hidden ${className}`}
    >
      {/* Dynamic cursor-tracking radial spotlight */}
      <div
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(420px circle at ${pos.x}% ${pos.y}%, ${spotlightColor}, transparent 65%)`,
        }}
      />
      <div className="relative z-20">{children}</div>
    </motion.div>
  );
}

/** Smooth blur-to-crisp cinematic section reveal as the user scrolls. */
export function CinematicReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.975, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.65, delay, ease: CINEMA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Soft animated metallic gradient shimmer across hero headlines. */
export function ShimmerText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`bg-gradient-to-r from-white via-amber-200 to-indigo-200 bg-[length:220%_auto] bg-clip-text text-transparent animate-[lf-shimmer_6s_linear_infinite] ${className}`}
    >
      {children}
    </span>
  );
}

/** Ambient drifting cinema bokeh particles for deep atmospheric polish. */
export function FloatingBokehField() {
  const orbs = [
    { left: "8%", top: "14%", size: 10, delay: 0, dur: 11, color: "rgba(251,191,36,0.32)" },
    { left: "84%", top: "18%", size: 14, delay: 1.5, dur: 13, color: "rgba(99,102,241,0.3)" },
    { left: "22%", top: "62%", size: 8, delay: 0.8, dur: 10, color: "rgba(16,185,129,0.28)" },
    { left: "72%", top: "70%", size: 12, delay: 2.2, dur: 14, color: "rgba(251,191,36,0.22)" },
    { left: "48%", top: "30%", size: 6, delay: 3.1, dur: 12, color: "rgba(255,255,255,0.24)" },
    { left: "92%", top: "54%", size: 9, delay: 0.4, dur: 15, color: "rgba(129,140,248,0.28)" },
    { left: "14%", top: "86%", size: 11, delay: 1.8, dur: 12, color: "rgba(251,191,36,0.2)" },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {orbs.map((o, i) => (
        <motion.span
          key={i}
          initial={{ y: 0, opacity: 0.25 }}
          animate={{
            y: [-18, 22, -18],
            x: [-10, 12, -10],
            opacity: [0.22, 0.58, 0.22],
            scale: [1, 1.25, 1],
          }}
          transition={{
            duration: o.dur,
            delay: o.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute rounded-full blur-[2px]"
          style={{
            left: o.left,
            top: o.top,
            width: o.size,
            height: o.size,
            backgroundColor: o.color,
            boxShadow: `0 0 ${o.size * 2.5}px ${o.color}`,
          }}
        />
      ))}
    </div>
  );
}
