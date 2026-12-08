"use client";

import { use } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, ClipboardCheck, GraduationCap, Layers, Users } from "lucide-react";
import { getTraining } from "@/lib/api/trainings";
import { ApiError } from "@/lib/api/client";
import { LEVEL_BADGE, LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { TiltCard } from "@/components/motion/tilt-card";
import { cn } from "@/lib/utils";
import { mediaSrc } from "@/lib/media";

const NEXT_STEPS = [
  { icon: ClipboardCheck, text: "Fill the free registration form, then confirm your email and pay the one-time fee." },
  { icon: Layers, text: "Get placed in the class that matches your level." },
  { icon: GraduationCap, text: "Complete the program and certify for a token fee." },
];

export default function TrainingDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);

  const { data, isLoading, error } = useQuery({
    queryKey: ["training", slug],
    queryFn: () => getTraining(slug),
    retry: false,
  });

  if (isLoading) {
    return (
      <main className="flex-1">
        <div className="h-[420px] animate-pulse bg-ink" />
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-16 sm:px-6">
          <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
        </div>
      </main>
    );
  }

  if (error || !data) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-foreground">
          {notFound ? "Training not found" : "Something went wrong"}
        </h1>
        <p className="text-muted-foreground">
          {notFound ? "This training may have been removed or is no longer active." : "Please try again shortly."}
        </p>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/trainings">
            <ArrowLeft className="h-4 w-4" />
            Back to trainings
          </Link>
        </Button>
      </main>
    );
  }

  const { training } = data;
  const startDate = formatStartDate(training.startDate, "long");

  return (
    <main className="flex-1">
      <section className="relative overflow-hidden bg-ink text-white">
        {training.coverImage && (
          <Image
            src={mediaSrc(training.coverImage)}
            alt=""
            fill
            priority
            sizes="100vw"
            className="animate-ken-burns object-cover opacity-50"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/30" />
        <div aria-hidden className="grid-lines absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 md:pb-24 md:pt-20">
          <Link
            href="/trainings"
            className="mb-10 inline-flex items-center gap-2 text-sm font-medium text-white/70 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            All trainings
          </Link>
          <span
            className={cn(
              "mb-5 inline-block rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider",
              LEVEL_BADGE[training.level]
            )}
          >
            {LEVEL_LABEL[training.level]}
          </span>
          <h1 className="max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
            {training.title}
          </h1>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/75">
            {startDate && (
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-secondary" />
                Starts {startDate}
              </span>
            )}
            {training.capacity && (
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 text-secondary" />
                {training.capacity} seats
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1fr_360px]">
        <Reveal>
          <h2 className="mb-4 text-2xl font-bold text-foreground">About this program</h2>
          <p className="text-lg leading-relaxed text-foreground/85">{training.description}</p>

          <h2 className="mb-5 mt-12 text-2xl font-bold text-foreground">What happens next</h2>
          <ol className="space-y-4">
            {NEXT_STEPS.map((step, i) => (
              <li key={step.text} className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <step.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Step {i + 1}</p>
                  <p className="mt-0.5 font-medium text-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <TiltCard intensity={5} className="rounded-3xl">
            <div className="rounded-3xl border border-border bg-card p-7 shadow-[0_20px_60px_-25px_rgb(11_17_36/0.35)]">
              <p className="text-sm text-muted-foreground">Tuition</p>
              <p className="mt-1 text-4xl font-bold text-foreground">Free</p>
              <p className="mt-1 text-sm text-muted-foreground">Only a token fee for certification.</p>

              <dl className="mt-6 space-y-3 border-t border-border pt-6 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Level</dt>
                  <dd className="font-medium text-foreground">{LEVEL_LABEL[training.level]}</dd>
                </div>
                {startDate && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Starts</dt>
                    <dd className="font-medium text-foreground">{startDate}</dd>
                  </div>
                )}
                {training.capacity && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Capacity</dt>
                    <dd className="font-medium text-foreground">{training.capacity} learners</dd>
                  </div>
                )}
              </dl>

              <Button asChild size="lg" className="mt-7 h-12 w-full rounded-full shadow-lg shadow-primary/30">
                <Link href={`/apply?training=${training.slug}`}>Apply for this training</Link>
              </Button>
            </div>
          </TiltCard>
        </div>
      </section>
    </main>
  );
}
