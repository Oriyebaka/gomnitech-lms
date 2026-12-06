"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2, Mail } from "lucide-react";
import { verifyPayment } from "@/lib/api/payments";
import { submitRegistration } from "@/lib/api/registrations";
import { ApiError } from "@/lib/api/client";
import { registrationFormSchema, type RegistrationFormValues } from "@/lib/validation/registrations";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { AuthShell } from "@/components/auth-shell";

const FIELD_CLASS =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function RegisterForm({ reference }: { reference: string }) {
  const [submitted, setSubmitted] = useState<{ email: string; hasExistingAccount: boolean } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const paymentQuery = useQuery({
    queryKey: ["payment-verify", reference],
    queryFn: () => verifyPayment(reference),
    // Paystack redirects back immediately on confirmation, but give a slow
    // webhook/verify call on their side a few retries before giving up.
    retry: 3,
    retryDelay: 1500,
  });

  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationFormSchema),
    defaultValues: { hasInternetAccess: "yes", hasPC: "yes", motivation: "" },
  });

  const mutation = useMutation({
    mutationFn: (values: RegistrationFormValues) =>
      submitRegistration({
        reference,
        hasInternetAccess: values.hasInternetAccess === "yes",
        hasPC: values.hasPC === "yes",
        motivation: values.motivation,
      }),
    onSuccess: (data) => setSubmitted(data),
    onError: (err) => setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again."),
  });

  function onSubmit(values: RegistrationFormValues) {
    setFormError(null);
    mutation.mutate(values);
  }

  if (submitted) {
    return (
      <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]">
        <CardHeader>
          <CheckCircle2 className="h-10 w-10 text-secondary" />
          <CardTitle className="mt-3">Registration received</CardTitle>
          <CardDescription>
            {submitted.hasExistingAccount
              ? "You already have a Gomnitech account — we've added this application to it."
              : "One last step: check your inbox."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {submitted.hasExistingAccount ? (
            <Button asChild size="lg" className="w-full rounded-full">
              <Link href="/login">Log in to your dashboard</Link>
            </Button>
          ) : (
            <p className="flex items-start gap-3 rounded-xl bg-surface px-4 py-3 text-sm text-foreground">
              <Mail className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
              We&apos;ve sent a link to <strong>{submitted.email}</strong> to verify your email and create your
              account. It expires in 72 hours.
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  if (paymentQuery.isLoading) {
    return (
      <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]">
        <CardHeader>
          <CardTitle>Confirming your payment…</CardTitle>
          <CardDescription>This only takes a moment.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const payment = paymentQuery.data;
  if (!payment || !payment.paid) {
    return (
      <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]">
        <CardHeader>
          <CardTitle>We couldn&apos;t confirm this payment</CardTitle>
          <CardDescription>
            If you completed payment and still see this, wait a minute and refresh — otherwise, start again.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild size="lg" className="rounded-full">
            <Link href="/apply">Back to apply</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (payment.alreadyRegistered) {
    return (
      <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]">
        <CardHeader>
          <CardTitle>Already registered</CardTitle>
          <CardDescription>This payment was already used to complete a registration.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/login" className="text-sm text-primary underline underline-offset-4">
            Log in instead
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]">
      <CardHeader>
        <CardTitle className="text-xl">Complete your registration</CardTitle>
        <CardDescription>
          Payment confirmed for <strong>{payment.trainingTitle ?? "your training"}</strong>. A few more details.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="hasInternetAccess"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Do you have access to the internet?</FormLabel>
                  <FormControl>
                    <select {...field} className={FIELD_CLASS}>
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="hasPC"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Do you have access to a PC?</FormLabel>
                  <FormControl>
                    <select {...field} className={FIELD_CLASS}>
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="motivation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Why do you want to join?</FormLabel>
                  <FormControl>
                    <textarea {...field} rows={5} className={`py-2 ${FIELD_CLASS}`} />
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
              {mutation.isPending ? "Submitting…" : "Submit registration"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

function RegisterGate() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference");

  if (!reference) {
    return (
      <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]">
        <CardHeader>
          <CardTitle>Missing payment reference</CardTitle>
          <CardDescription>This page is only reached after paying from the apply page.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/apply" className="text-sm text-primary underline underline-offset-4">
            Go to apply
          </Link>
        </CardContent>
      </Card>
    );
  }

  return <RegisterForm reference={reference} />;
}

export default function RegisterPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <RegisterGate />
      </Suspense>
    </AuthShell>
  );
}
