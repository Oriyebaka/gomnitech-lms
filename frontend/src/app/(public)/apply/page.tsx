"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ClipboardList, CreditCard, Layers, Mail } from "lucide-react";
import { listTrainings } from "@/lib/api/trainings";
import { getRegistrationFee } from "@/lib/api/payments";
import { submitRegistration } from "@/lib/api/registrations";
import { ApiError } from "@/lib/api/client";
import { formatNaira } from "@/lib/currency";
import { registrationFormSchema, type RegistrationFormValues } from "@/lib/validation/registrations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Reveal } from "@/components/motion/reveal";

const FIELD_CLASS =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

// Fallback only — the real figure comes from GET /api/payments/fee so this page
// can never advertise a stale amount.
const FALLBACK_FEE_NGN = 25000;

function useFeeLabel() {
  const { data } = useQuery({ queryKey: ["registration-fee"], queryFn: getRegistrationFee });
  return formatNaira(data?.feeNgn ?? FALLBACK_FEE_NGN);
}

function RegistrationForm({ feeLabel }: { feeLabel: string }) {
  const searchParams = useSearchParams();
  const preselectedSlug = searchParams.get("training");
  const [sentTo, setSentTo] = useState<{ email: string; alreadyPaid: boolean } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data } = useQuery({ queryKey: ["trainings"], queryFn: () => listTrainings() });
  const trainings = data?.trainings ?? [];

  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      trainingId: "",
      levelSelected: "BEGINNER",
      hasInternetAccess: "yes",
      hasPC: "yes",
      motivation: "",
    },
  });

  const preselectedId = trainings.find((t) => t.slug === preselectedSlug)?.id;
  useEffect(() => {
    if (preselectedId && !form.getValues("trainingId")) form.setValue("trainingId", preselectedId);
  }, [preselectedId, form]);

  const mutation = useMutation({
    mutationFn: (values: RegistrationFormValues) =>
      submitRegistration({
        name: values.name,
        email: values.email,
        phone: values.phone,
        trainingId: values.trainingId,
        levelSelected: values.levelSelected,
        hasInternetAccess: values.hasInternetAccess === "yes",
        hasPC: values.hasPC === "yes",
        motivation: values.motivation,
      }),
    onSuccess: (result) => setSentTo(result),
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    },
  });

  function onSubmit(values: RegistrationFormValues) {
    setFormError(null);
    mutation.mutate(values);
  }

  if (sentTo) {
    return (
      <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.35)]">
        <CardHeader>
          <Mail className="h-10 w-10 text-primary" />
          <CardTitle className="mt-3">Check your inbox</CardTitle>
          <CardDescription>
            Your registration is in. We&apos;ve emailed <strong>{sentTo.email}</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="rounded-xl bg-surface px-4 py-3 text-sm text-foreground">
            {sentTo.alreadyPaid
              ? "Your fee is already paid — the link in that email takes you straight to choosing a password."
              : `Open the link in that email to confirm your address and pay the one-time ${feeLabel} fee. Your place is confirmed once the payment goes through.`}
          </p>
          <p className="text-xs text-muted-foreground">
            Nothing after a few minutes? Check your spam folder, or submit the form again to get a fresh link.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.35)]">
      <CardHeader>
        <CardTitle className="text-xl">Registration form</CardTitle>
        <CardDescription>
          Free to fill in. We&apos;ll email you a link to confirm your address and pay the {feeLabel} administrative
          &amp; certificate fee.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl>
                    <Input type="tel" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="trainingId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Training</FormLabel>
                  <FormControl>
                    <select {...field} className={FIELD_CLASS}>
                      <option value="" disabled>
                        Select a training
                      </option>
                      {trainings.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="levelSelected"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your level</FormLabel>
                  <FormControl>
                    <select {...field} className={FIELD_CLASS}>
                      <option value="BEGINNER">Beginner</option>
                      <option value="INTERMEDIATE">Intermediate</option>
                      <option value="ADVANCED">Advanced</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
            <p className="text-center text-xs text-muted-foreground">
              Already registered?{" "}
              <Link href="/login" className="font-medium text-primary underline underline-offset-4">
                Log in
              </Link>
            </p>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export default function ApplyPage() {
  const feeLabel = useFeeLabel();

  const steps = [
    { icon: ClipboardList, title: "Fill the registration form", body: "Free, and open to everyone — no payment to get started." },
    { icon: Mail, title: "Confirm your email", body: "We'll email you a link to verify your address." },
    { icon: CreditCard, title: `Pay the ${feeLabel} fee`, body: "A one-time administrative & certificate fee, paid from that same link." },
    { icon: Layers, title: "Get placed", body: "Our team reviews paid registrations and places you in a beginner, intermediate or advanced class." },
  ];

  return (
    <main className="relative flex-1 overflow-hidden bg-surface">
      <div aria-hidden className="absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-primary/15 blur-[100px]" />
      <div className="relative mx-auto grid max-w-6xl items-start gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1fr_480px]">
        <Reveal>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Training application</p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
            Start your path into <span className="text-primary">cybersecurity</span>
          </h1>
          <p className="mt-5 max-w-lg text-muted-foreground sm:text-lg">
            Registering is free. The training itself is free too, as part of our commitment to training 1,000 people
            — only the one-time {feeLabel} administrative &amp; certificate fee applies, after you register.
          </p>
          <ol className="mt-10 space-y-5">
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-blue-600 text-white shadow-lg shadow-primary/25">
                  <step.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-bold text-foreground">
                    {i + 1}. {step.title}
                  </p>
                  <p className="text-sm text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>

        <Suspense fallback={null}>
          <RegistrationForm feeLabel={feeLabel} />
        </Suspense>
      </div>
    </main>
  );
}
