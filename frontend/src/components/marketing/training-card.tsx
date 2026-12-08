import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Users } from "lucide-react";
import type { Training } from "@/lib/api/trainings";
import { LEVEL_BADGE, LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { TiltCard } from "@/components/motion/tilt-card";
import { cn } from "@/lib/utils";
import { mediaSrc } from "@/lib/media";

export function TrainingCard({ training }: { training: Training }) {
  const startDate = formatStartDate(training.startDate);

  return (
    <TiltCard intensity={7} className="h-full rounded-2xl">
      <Link
        href={`/trainings/${training.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_10px_40px_-18px_rgb(11_17_36/0.25)] transition-shadow hover:shadow-[0_24px_60px_-20px_rgb(37_63_218/0.4)]"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-muted">
          {training.coverImage ? (
            <Image
              src={mediaSrc(training.coverImage)}
              alt={training.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            // Cover image is optional on Training — fall back to the brand mark
            // rather than leaving an empty grey rectangle on the public site.
            <div className="absolute inset-0 bg-gradient-to-br from-primary via-blue-700 to-ink">
              <div aria-hidden className="brand-pattern absolute inset-0 opacity-[0.12]" />
            </div>
          )}
          <span
            className={cn(
              "absolute left-4 top-4 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider shadow-sm",
              LEVEL_BADGE[training.level]
            )}
          >
            {LEVEL_LABEL[training.level]}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {startDate && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-primary" />
                Starts {startDate}
              </span>
            )}
            {training.capacity && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary" />
                {training.capacity} seats
              </span>
            )}
          </div>

          <h3 className="text-lg font-bold leading-snug text-foreground sm:text-xl">{training.title}</h3>
          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">
            {training.description}
          </p>

          <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
            <div>
              <p className="text-xl font-bold text-foreground">Free</p>
              <p className="text-[11px] text-muted-foreground">Token certification fee</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white shadow-md shadow-primary/30 transition-transform group-hover:translate-x-0.5">
              View program
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Link>
    </TiltCard>
  );
}
