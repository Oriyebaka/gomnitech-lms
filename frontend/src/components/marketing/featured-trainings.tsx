"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { listTrainings } from "@/lib/api/trainings";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/marketing/section-heading";
import { TrainingCard } from "@/components/marketing/training-card";

export function TrainingGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="aspect-[16/10] animate-pulse bg-muted" />
          <div className="space-y-3 p-6">
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FeaturedTrainings() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["trainings"], queryFn: () => listTrainings() });
  const trainings = (data?.trainings ?? []).slice(0, 3);

  return (
    <section className="bg-surface py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Free training programs"
          title={
            <>
              Featured <em>Trainings</em>
            </>
          }
          description="Choose the program that matches your experience level and career goals."
        />

        {isLoading && <TrainingGridSkeleton />}
        {isError && (
          <p className="text-center text-muted-foreground">
            Couldn&apos;t load trainings right now. Please try again shortly.
          </p>
        )}

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trainings.map((training, i) => (
            <Reveal key={training.id} delay={i * 0.1} className="h-full">
              <TrainingCard training={training} />
            </Reveal>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Button asChild variant="outline" size="lg" className="rounded-full border-primary/30 px-7 text-primary">
            <Link href="/trainings">
              View all trainings
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
