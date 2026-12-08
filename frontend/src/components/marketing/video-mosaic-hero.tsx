"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowRight, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

const COLS = 8;
const ROWS = 3;
const MOBILE_COLS = 4;

type TileState = "frost" | "clear" | "tint";

// Deterministic starting pattern (no Math.random during render, so SSR and
// hydration agree). Tiles then drift between states on an interval.
const INITIAL_PATTERN: TileState[] = (
  "fcffcfct" + "cftcfffc" + "ffcfcfcf"
)
  .split("")
  .map((c) => (c === "f" ? "frost" : c === "c" ? "clear" : "tint"));

const ENTER =
  "animate-in fade-in slide-in-from-bottom-6 duration-700 fill-mode-both motion-reduce:animate-none";

const NEXT_STATE: Record<TileState, TileState> = { frost: "clear", clear: "tint", tint: "frost" };

const CLIPS = [
  { src: "/videos/soc-room.mp4", poster: "/videos/soc-room-poster.jpg" },
  { src: "/videos/soc-team.mp4", poster: "/videos/soc-team-poster.jpg" },
];

interface Feature {
  n: string;
  title: string;
  body: string;
  col: number;
  row: number;
  accent?: boolean;
}

const FEATURES: Feature[] = [
  { n: "01", title: "Free Training", body: "Courses at no cost, as part of our goal to train 1,000 people.", col: 2, row: 0 },
  { n: "02", title: "Entrance Assessment", body: "A timed test places you at the right level.", col: 6, row: 1 },
  { n: "03", title: "Job-Ready Skills", body: "Hands-on learning with a clear pathway into tech.", col: 4, row: 2, accent: true },
];

const FEATURE_CELLS = new Set(FEATURES.map((f) => f.row * COLS + f.col));

function FlipCard({ feature }: { feature: Feature }) {
  const [flipped, setFlipped] = useState(false);
  const reduce = useReducedMotion();

  return (
    <button
      type="button"
      aria-pressed={flipped}
      onClick={() => setFlipped((v) => !v)}
      onMouseEnter={() => setFlipped(true)}
      onMouseLeave={() => setFlipped(false)}
      className="relative z-20 h-full w-full cursor-pointer text-left [perspective:800px]"
      style={{ gridColumn: feature.col + 1, gridRow: feature.row + 1 }}
    >
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        animate={{ rotateY: flipped && !reduce ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 18 }}
      >
        <div
          className={cn(
            "absolute inset-0 flex flex-col justify-between rounded-sm p-3 shadow-2xl [backface-visibility:hidden] lg:p-4",
            feature.accent ? "bg-secondary text-white" : "bg-white/90 text-ink"
          )}
        >
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-semibold opacity-70">{feature.n}</span>
            <Plus className="h-4 w-4 opacity-70" />
          </div>
          <span className="text-sm font-semibold leading-tight lg:text-base">{feature.title}</span>
        </div>
        <div
          className={cn(
            "absolute inset-0 flex items-center rounded-sm p-3 text-xs leading-snug shadow-2xl [backface-visibility:hidden] [transform:rotateY(180deg)] lg:p-4 lg:text-sm",
            feature.accent ? "bg-white text-ink" : "bg-primary text-white"
          )}
        >
          {feature.body}
        </div>
      </motion.div>
    </button>
  );
}

export function VideoMosaicHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const roomRef = useRef<HTMLVideoElement>(null);
  const teamRef = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const playVideo = useMediaQuery("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
  const wide = useMediaQuery("(min-width: 768px)");
  const [active, setActive] = useState(0);
  const [tiles, setTiles] = useState<TileState[]>(INITIAL_PATTERN);

  // Cursor-driven tilt (-0.5..0.5 across the hero), spring-smoothed.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const tiltY = useSpring(useTransform(mx, [-0.5, 0.5], [-7, 7]), { stiffness: 120, damping: 20 });
  const tiltX = useSpring(useTransform(my, [-0.5, 0.5], [5, -5]), { stiffness: 120, damping: 20 });

  // Scroll-driven depth: the stage tips back and recedes as the hero scrolls away.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const scrollTilt = useTransform(scrollYProgress, [0, 1], [0, 24]);
  const stageScale = useTransform(scrollYProgress, [0, 1], [1, 0.86]);
  const stageY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const rotateX = useTransform(() => tiltX.get() + scrollTilt.get());
  const textY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => {
      setTiles((prev) => {
        const next = [...prev];
        for (let k = 0; k < 2; k++) {
          const i = Math.floor(Math.random() * next.length);
          if (!FEATURE_CELLS.has(i)) next[i] = NEXT_STATE[next[i]];
        }
        return next;
      });
    }, 1400);
    return () => window.clearInterval(id);
  }, [reduce]);

  useEffect(() => {
    if (playVideo) roomRef.current?.play().catch(() => {});
  }, [playVideo]);

  function handleEnded(finished: number) {
    const next = finished === 0 ? 1 : 0;
    const el = next === 0 ? roomRef.current : teamRef.current;
    if (el) {
      el.currentTime = 0;
      el.play().catch(() => {});
    }
    setActive(next);
  }

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    if (reduce || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  return (
    <section
      ref={sectionRef}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className="relative overflow-hidden bg-ink pb-16 pt-12 text-white sm:pt-16 md:pb-24"
    >
      <div aria-hidden className="grid-lines absolute inset-0" />
      <div
        aria-hidden
        className="absolute -left-40 top-0 h-[480px] w-[780px] rounded-full bg-primary/30 blur-[120px]"
      />

      {/* Editorial split: headline left, supporting copy + CTAs right, both on the
          stage's left edge, so the text block stays short and the mosaic shows above the fold. */}
      <motion.div
        style={reduce ? undefined : { y: textY, opacity: textOpacity }}
        className="relative mx-auto grid max-w-6xl gap-7 px-4 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-14"
      >
        {/* CSS (not JS) entrance so the headline paints before hydration — good for LCP and slow phones. */}
        <div>
          <span
            className={`${ENTER} inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-white/80 backdrop-blur`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-secondary" />
            Free cybersecurity training for 1,000 learners
          </span>
          <h1
            className={`${ENTER} delay-100 mt-5 text-balance text-[2.5rem] font-bold leading-[1.04] tracking-tight sm:text-5xl lg:text-[3.5rem] xl:text-6xl`}
          >
            Building Practical Technology Solutions with <span className="text-secondary">Real Impact</span>
          </h1>
        </div>

        <div className="lg:border-l lg:border-white/10 lg:pb-1.5 lg:pl-8">
          <p className={`${ENTER} delay-200 text-[15px] leading-relaxed text-white/70 sm:text-base`}>
            Gomnitech Solutions is a growing technology startup focused on helping businesses and individuals navigate
            today&apos;s digital world with confidence. We provide practical IT support, modern cybersecurity
            solutions, and tailored digital services while actively investing in the next generation of tech
            professionals through our free cybersecurity training initiative.
          </p>
          <div className={`${ENTER} delay-300 mt-7 flex flex-col gap-3 sm:flex-row`}>
            <Button asChild size="lg" variant="secondary" className="h-12 px-6 text-base">
              <Link href="/trainings">
                Free Training Program
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 border-white/25 bg-white/5 px-6 text-base text-white backdrop-blur hover:bg-white hover:text-ink"
            >
              <Link href="/services">Explore Services</Link>
            </Button>
          </div>
        </div>
      </motion.div>

      <div className="relative mx-auto mt-10 max-w-6xl px-4 sm:px-6 lg:mt-12 [perspective:1400px]">
        <motion.div
          // No downward drift on small screens: the feature list sits directly below the stage there.
          style={reduce ? undefined : { rotateX, rotateY: tiltY, scale: stageScale, y: wide ? stageY : 0 }}
          className="relative overflow-hidden rounded-2xl border border-white/10 shadow-[0_40px_120px_-20px_rgb(37_63_218/0.55)]"
        >
          {/* Video layer */}
          <div aria-hidden className="absolute inset-0">
            <Image
              src={CLIPS[0].poster}
              alt=""
              fill
              priority
              sizes="(max-width: 1200px) 100vw, 1200px"
              className={cn("object-cover", !playVideo && "animate-ken-burns")}
            />
            {playVideo && (
              <>
                <video
                  ref={roomRef}
                  src={CLIPS[0].src}
                  poster={CLIPS[0].poster}
                  muted
                  playsInline
                  preload="auto"
                  onEnded={() => handleEnded(0)}
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover transition-opacity duration-1000",
                    active === 0 ? "opacity-100" : "opacity-0"
                  )}
                />
                <video
                  ref={teamRef}
                  src={CLIPS[1].src}
                  poster={CLIPS[1].poster}
                  muted
                  playsInline
                  preload="auto"
                  onEnded={() => handleEnded(1)}
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover transition-opacity duration-1000",
                    active === 1 ? "opacity-100" : "opacity-0"
                  )}
                />
              </>
            )}
            <div className="absolute inset-0 bg-ink/25" />
          </div>

          {/* Mosaic layer */}
          <div className="relative grid grid-cols-4 md:grid-cols-8">
            {tiles.map((state, i) => {
              const col = i % COLS;
              const row = Math.floor(i / COLS);
              const desktopOnly = col >= MOBILE_COLS;
              return (
                <motion.div
                  key={i}
                  aria-hidden
                  initial={reduce ? false : { rotateX: -90, opacity: 0 }}
                  animate={{ rotateX: 0, opacity: 1 }}
                  transition={{ duration: 0.7, delay: 0.35 + (col + row) * 0.06, ease: [0.22, 1, 0.36, 1] }}
                  style={{ gridColumn: col + 1, gridRow: row + 1, transformPerspective: 600 }}
                  className={cn(
                    "group/tile relative aspect-square border-[0.5px] border-white/10",
                    desktopOnly && "hidden md:block"
                  )}
                >
                  <div
                    className={cn(
                      "absolute inset-0 bg-white/10 backdrop-blur-md transition-opacity duration-1000 group-hover/tile:opacity-0",
                      state === "frost" ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <div
                    className={cn(
                      "absolute inset-0 bg-primary/35 mix-blend-multiply transition-opacity duration-1000 group-hover/tile:opacity-0",
                      state === "tint" ? "opacity-100" : "opacity-0"
                    )}
                  />
                </motion.div>
              );
            })}

            {FEATURES.map((feature) => (
              <div key={feature.n} className="hidden md:contents">
                <FlipCard feature={feature} />
              </div>
            ))}
          </div>
        </motion.div>

        {/* On small screens the tiles are too small for cards, so list them under the stage. */}
        <div className="mt-6 grid gap-3 md:hidden">
          {FEATURES.map((f) => (
            <div
              key={f.n}
              className={cn(
                "flex items-start gap-4 rounded-xl border p-4",
                f.accent ? "border-secondary/40 bg-secondary/15" : "border-white/10 bg-white/5"
              )}
            >
              <span className="text-xs font-semibold text-secondary">{f.n}</span>
              <div>
                <p className="font-semibold">{f.title}</p>
                <p className="mt-1 text-sm text-white/70">{f.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
