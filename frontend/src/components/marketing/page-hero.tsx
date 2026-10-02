import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface PageHeroProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  image?: string;
  align?: "left" | "center";
  children?: ReactNode;
}

/** Wrap the accent word of `title` in <em> to render it in the secondary colour. */
export function PageHero({ eyebrow, title, description, image, align = "left", children }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      {image && (
        <Image
          src={image}
          alt=""
          fill
          priority
          sizes="100vw"
          aria-hidden
          className="animate-ken-burns object-cover opacity-35"
        />
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-ink/40 via-ink/70 to-ink" />
      <div aria-hidden className="grid-lines absolute inset-0" />
      <div
        aria-hidden
        className="absolute -left-40 top-0 h-[420px] w-[620px] rounded-full bg-primary/35 blur-[110px]"
      />
      <div
        className={cn(
          "relative mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28",
          align === "center" && "text-center"
        )}
      >
        {eyebrow && (
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-secondary">{eyebrow}</p>
        )}
        <h1
          className={cn(
            "max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl [&_em]:not-italic [&_em]:text-secondary",
            align === "center" && "mx-auto"
          )}
        >
          {title}
        </h1>
        {description && (
          <p
            className={cn(
              "mt-6 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg",
              align === "center" && "mx-auto"
            )}
          >
            {description}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
