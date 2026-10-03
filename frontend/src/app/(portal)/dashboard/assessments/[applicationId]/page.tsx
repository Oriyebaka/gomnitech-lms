"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { getAttempt } from "@/lib/api/attempts";
import { ApiError } from "@/lib/api/client";
import { InProgressAttempt } from "@/components/assessments/in-progress-attempt";
import { CompletedAttempt } from "@/components/assessments/completed-attempt";
import { Button } from "@/components/ui/button";

export default function TakeAssessmentPage({ params }: { params: Promise<{ applicationId: string }> }) {
  const { applicationId } = use(params);

  const { data, isLoading, error } = useQuery({
    queryKey: ["attempt", applicationId],
    queryFn: () => getAttempt(applicationId),
    retry: false,
    // The timer is authoritative on the server — re-check periodically so a
    // long-idle tab still notices once the deadline has actually passed.
    refetchInterval: (query) => (query.state.data?.attempt.status === "IN_PROGRESS" ? 30_000 : false),
  });

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;
  }

  if (error || !data) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-foreground">
          {notFound ? "No assessment attempt found for this application." : "Something went wrong."}
        </p>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/dashboard/assessments">
            <ArrowLeft className="h-4 w-4" />
            Back to assessments
          </Link>
        </Button>
      </div>
    );
  }

  const { attempt } = data;

  return attempt.status === "IN_PROGRESS" ? (
    <InProgressAttempt applicationId={applicationId} attempt={attempt} />
  ) : (
    <CompletedAttempt attempt={attempt} />
  );
}
