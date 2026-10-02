"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap, Laptop, UserCheck } from "lucide-react";
import { listTrainings, type Level } from "@/lib/api/trainings";
import { LEVEL_LABEL } from "@/lib/training-level";
import { PageHero } from "@/components/marketing/page-hero";
import { TrainingCard } from "@/components/marketing/training-card";
import { TrainingGridSkeleton } from "@/components/marketing/featured-trainings";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

const FILTERS: (Level | "ALL")[] = ["ALL", "BEGINNER", "INTERMEDIATE", "ADVANCED"];

const REASONS = [
  {
    icon: UserCheck,
    title: "Expert-Led Instruction",
    description: "Learn from practitioners with active security industry experience.",
  },
  { icon: Laptop, title: "Hands-On Practice", description: "Work through real-world scenarios, not just theory." },
  {
    icon: GraduationCap,
    title: "A Clear Path Forward",
    description: "Entrance assessments place you at the right level, from beginner to advanced.",
  },
];

export default function TrainingsPage() {
  const [level, setLevel] = useState<Level | "ALL">("ALL");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["trainings", level],
    queryFn: () => listTrainings(level === "ALL" ? undefined : level),
  });
  const trainings = data?.trainings ?? [];

  return (
    <main className="flex-1">
      <PageHero
        eyebrow="Free training programs"
        title={
          <>
            Cybersecurity <em>Training</em> Programs
          </>
        }
        description="Elevate your skills with industry-leading cybersecurity training. From foundational concepts to advanced penetration testing, our programs prepare you for real-world security challenges — free, as part of our commitment to training 1,000 people."
        image="/assets/images/trainings/cybersecurity.jpg"
      />

      <section className="bg-surface py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Available <span className="text-primary">Programs</span>
              </h2>
              <p className="mt-2 text-muted-foreground">
                Choose the program that matches your experience level and career goals
              </p>
            </div>
            <div role="group" aria-label="Filter by level" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={level === f}
                  onClick={() => setLevel(f)}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                    level === f
                      ? "border-primary bg-primary text-white shadow-md shadow-primary/25"
                      : "border-border bg-card text-foreground/80 hover:border-primary/40 hover:text-primary"
                  )}
                >
                  {f === "ALL" ? "All levels" : LEVEL_LABEL[f]}
                </button>
              ))}
            </div>
          </div>

          {isLoading && <TrainingGridSkeleton />}

          {isError && (
            <p className="text-center text-destructive">
              Couldn&apos;t load trainings right now. Please try again shortly.
            </p>
          )}

          {!isLoading && !isError && trainings.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border bg-card py-16 text-center">
              <GraduationCap className="mx-auto mb-4 h-14 w-14 text-muted-foreground/40" />
              <p className="text-lg text-muted-foreground">
                No training programs are currently available. Please check back later.
              </p>
            </div>
          )}

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {trainings.map((training, i) => (
              <Reveal key={training.id} delay={i * 0.08} className="h-full">
                <TrainingCard training={training} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
            <Reveal>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Why us</p>
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Why Choose Our <span className="text-primary">Programs?</span>
              </h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">
                Our cybersecurity training programs are designed by industry practitioners with hands-on security
                experience. Each course emphasizes practical skills, structured assessment, and a clear path forward.
              </p>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-3">
              {REASONS.map((r, i) => (
                <Reveal key={r.title} delay={i * 0.1} className="h-full">
                  <div className="h-full rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-1 hover:shadow-lg">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <r.icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-bold text-foreground">{r.title}</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">{r.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
