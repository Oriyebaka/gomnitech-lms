"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { completeRegistration, registrationStatus } from "@/lib/api/registrations";
import { ApiError } from "@/lib/api/client";
import { formatKobo } from "@/lib/currency";
import { useAuthStore } from "@/lib/store/auth-store";
import { createAccountSchema, type CreateAccountFormValues } from "@/lib/validation/registrations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthShell } from "@/components/auth-shell";

const CARD_CLASS = "w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]";

/**
 * Final step of the flow (CLAUDE.md section 9a). Paystack redirects here; this
 * is where a paid registration finally becomes a User + Application in Mongo.
 * The status call only decides what to render — the backend re-verifies the
 * payment itself before creating anything.
 */
function CreateAccountPanel({ reference }: { reference: string }) {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const statusQuery = useQuery({
    queryKey: ["registration-status", reference],
    queryFn: () => registrationStatus(reference),
    // Paystack redirects back as soon as it confirms, but give a slow verify on
    // their side a few retries before giving up.
    retry: 3,
    retryDelay: 1500,
  });

  const form = useForm<CreateAccountFormValues>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const mutation = useMutation({
    mutationFn: (values?: CreateAccountFormValues) =>
      completeRegistration({ reference, password: values?.password }),
    onSuccess: (result) => {
      if (result.token && result.user) {
        setAuth(result.token, result.user);
        router.push("/dashboard");
        return;
      }
      // Existing account: nothing to log into here, they already have a password.
      setDone(true);
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    },
  });

  if (statusQuery.isLoading) {
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CardTitle>Confirming your payment…</CardTitle>
          <CardDescription>This only takes a moment.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const status = statusQuery.data;

  if (!status || !status.paid) {
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CardTitle>We couldn&apos;t confirm this payment</CardTitle>
          <CardDescription>
            If you completed payment and still see this, wait a minute and refresh this page — your reference is{" "}
            <strong>{reference}</strong>. Otherwise you can start again from your email link.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={() => statusQuery.refetch()} size="lg" className="rounded-full">
            Check again
          </Button>
          <Button asChild variant="outline" size="lg" className="rounded-full">
            <Link href="/apply">Back to the form</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (done || status.alreadyCompleted) {
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CheckCircle2 className="h-10 w-10 text-secondary" />
          <CardTitle className="mt-3">You&apos;re all set</CardTitle>
          <CardDescription>
            Your application for <strong>{status.trainingTitle}</strong> is in, and our team will review it for class
            placement.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild size="lg" className="w-full rounded-full">
            <Link href="/login">Log in to your dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  // The paying email already has an account — no password needed, just turn the
  // confirmed payment into an application.
  if (!status.needsPassword) {
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CheckCircle2 className="h-10 w-10 text-secondary" />
          <CardTitle className="mt-3">Payment confirmed</CardTitle>
          <CardDescription>
            You already have a Gomnitech account for <strong>{status.email}</strong>, so there&apos;s no password to
            set — we&apos;ll add this application to it.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {formError}
            </p>
          )}
          <Button
            size="lg"
            className="h-11 w-full rounded-full"
            disabled={mutation.isPending}
            onClick={() => {
              setFormError(null);
              mutation.mutate(undefined);
            }}
          >
            {mutation.isPending ? "Finishing up…" : "Add this application to my account"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CheckCircle2 className="h-10 w-10 text-secondary" />
        <CardTitle className="mt-3">Payment confirmed</CardTitle>
        <CardDescription>
          {formatKobo(status.amount, status.currency)} received for <strong>{status.trainingTitle}</strong>. Choose a
          password to finish setting up your account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => {
            setFormError(null);
            mutation.mutate(values);
          })} className="space-y-5">
            <div className="rounded-xl bg-surface px-4 py-3 text-sm">
              <p className="text-muted-foreground">Your login email</p>
              <p className="font-medium text-foreground">{status.email}</p>
            </div>
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm password</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {formError && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </p>
            )}
            <Button type="submit" size="lg" className="h-11 w-full rounded-full" disabled={mutation.isPending}>
              {mutation.isPending ? "Creating your account…" : "Create my account"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

function CreateAccountGate() {
  const reference = useSearchParams().get("reference");

  if (!reference) {
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CardTitle>Missing payment reference</CardTitle>
          <CardDescription>This page is only reached after paying from your registration email.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/apply" className="text-sm text-primary underline underline-offset-4">
            Go to the registration form
          </Link>
        </CardContent>
      </Card>
    );
  }

  return <CreateAccountPanel reference={reference} />;
}

export default function CreateAccountPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <CreateAccountGate />
      </Suspense>
    </AuthShell>
  );
}
