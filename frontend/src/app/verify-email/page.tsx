"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2, CreditCard, PartyPopper } from "lucide-react";
import { verifyRegistration } from "@/lib/api/registrations";
import { initializePayment } from "@/lib/api/payments";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AuthShell } from "@/components/auth-shell";

const CARD_CLASS = "w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]";

/**
 * Reached only from the selection email (CLAUDE.md section 9a) — an admin has
 * already chosen this applicant by hand. Loading the page verifies the email
 * address, and it is the only route to the payment step. No amount is quoted
 * here; Paystack's own checkout shows the figure.
 */
function ContinuePanel({ token }: { token: string }) {
  const [payError, setPayError] = useState<string | null>(null);

  const verifyQuery = useQuery({
    queryKey: ["registration-verify", token],
    queryFn: () => verifyRegistration(token),
    retry: false,
  });

  const payMutation = useMutation({
    mutationFn: () => initializePayment(token),
    onSuccess: (data) => {
      // Hosted Paystack checkout — no card details ever touch our frontend.
      window.location.href = data.authorizationUrl;
    },
    onError: (err) => {
      setPayError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    },
  });

  if (verifyQuery.isLoading) {
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CardTitle>Confirming your email…</CardTitle>
          <CardDescription>This only takes a moment.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (verifyQuery.isError || !verifyQuery.data) {
    const message =
      verifyQuery.error instanceof ApiError
        ? verifyQuery.error.message
        : "This link is invalid or has expired.";
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CardTitle>We couldn&apos;t open this link</CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild size="lg" className="rounded-full">
            <Link href="/apply">Fill the form again</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const registration = verifyQuery.data;

  if (registration.completed) {
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CardTitle>You&apos;re already set up</CardTitle>
          <CardDescription>This registration has been completed and your account exists.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild size="lg" className="rounded-full">
            <Link href="/login">Log in to your dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Paid, but they never finished choosing a password — send them to that step
  // rather than asking them to pay a second time.
  if (registration.paid && registration.paymentReference) {
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CheckCircle2 className="h-10 w-10 text-secondary" />
          <CardTitle className="mt-3">Your payment is already confirmed</CardTitle>
          <CardDescription>One step left: choose a password for your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild size="lg" className="w-full rounded-full">
            <Link href={`/create-account?reference=${encodeURIComponent(registration.paymentReference)}`}>
              Finish setting up my account
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <PartyPopper className="h-10 w-10 text-secondary" />
        <CardTitle className="mt-3">Congratulations, {registration.name}</CardTitle>
        <CardDescription>
          You&apos;ve been selected for <strong>{registration.trainingTitle}</strong>. One step left to confirm your
          place.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="space-y-2 rounded-xl bg-surface px-4 py-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Email</dt>
            <dd className="font-medium text-foreground">{registration.email}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Training</dt>
            <dd className="font-medium text-foreground">{registration.trainingTitle}</dd>
          </div>
        </dl>

        <p className="text-sm text-muted-foreground">
          The training itself is free. A one-time administrative and certificate payment confirms your place — the
          amount is shown on the secure payment page before you pay anything.
        </p>

        {payError && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {payError}
          </p>
        )}

        <Button
          size="lg"
          className="h-11 w-full rounded-full"
          disabled={payMutation.isPending}
          onClick={() => {
            setPayError(null);
            payMutation.mutate();
          }}
        >
          <CreditCard className="mr-2 h-4 w-4" />
          {payMutation.isPending ? "Redirecting to payment…" : "Continue to secure payment"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Payment is handled by Paystack. We never see your card details.
        </p>
      </CardContent>
    </Card>
  );
}

function ContinueGate() {
  const token = useSearchParams().get("token");

  if (!token) {
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CardTitle>Missing link</CardTitle>
          <CardDescription>Open this page from the link in your registration email.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/apply" className="text-sm text-primary underline underline-offset-4">
            Go to the registration form
          </Link>
        </CardContent>
      </Card>
    );
  }

  return <ContinuePanel token={token} />;
}

export default function VerifyEmailPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <ContinueGate />
      </Suspense>
    </AuthShell>
  );
}
