"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CreditCard, GraduationCap, Layers, Mail } from "lucide-react";
import { listTrainings } from "@/lib/api/trainings";
import { initializePayment } from "@/lib/api/payments";
import { ApiError } from "@/lib/api/client";
import { startApplicationSchema, type StartApplicationFormValues } from "@/lib/validation/payments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Reveal } from "@/components/motion/reveal";

const FIELD_CLASS =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const REGISTRATION_FEE_LABEL = "₦25,000";

const STEPS = [
  { icon: CreditCard, title: "Pay the registration fee", body: `A one-time ${REGISTRATION_FEE_LABEL} administrative & certificate fee.` },
  { icon: Mail, title: "Fill the registration form", body: "Tell us a bit about yourself and why you want in." },
  { icon: GraduationCap, title: "Verify your email", body: "We'll email you a link to verify your address and create your account." },
  { icon: Layers, title: "Get placed", body: "Our team reviews registrations and places you in a beginner, intermediate or advanced class." },
];

function ApplyForm() {
  const searchParams = useSearchParams();
  const preselectedSlug = searchParams.get("training");
  const [formError, setFormError] = useState<string | null>(null);

  const { data } = useQuery({ queryKey: ["trainings"], queryFn: () => listTrainings() });
  const trainings = data?.trainings ?? [];

  const form = useForm<StartApplicationFormValues>({
    resolver: zodResolver(startApplicationSchema),
    defaultValues: { name: "", email: "", phone: "", trainingId: "", levelSelected: "BEGINNER" },
  });

  const preselectedId = trainings.find((t) => t.slug === preselectedSlug)?.id;
  useEffect(() => {
    if (preselectedId && !form.getValues("trainingId")) form.setValue("trainingId", preselectedId);
  }, [preselectedId, form]);

  const mutation = useMutation({
    mutationFn: initializePayment,
    onSuccess: (data) => {
      // Hosted Paystack checkout — no card details ever touch our frontend.
      window.location.href = data.authorizationUrl;
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    },
  });

  function onSubmit(values: StartApplicationFormValues) {
    setFormError(null);
    mutation.mutate(values);
  }

  return (
    <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.35)]">
      <CardHeader>
        <CardTitle className="text-xl">Start your application</CardTitle>
        <CardDescription>
          Pay the {REGISTRATION_FEE_LABEL} administrative &amp; certificate fee to continue to the registration form.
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
            {formError && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </p>
            )}
            <Button type="submit" size="lg" className="h-11 w-full rounded-full" disabled={mutation.isPending}>
              {mutation.isPending ? "Redirecting to payment…" : `Pay ${REGISTRATION_FEE_LABEL} to continue`}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Already registered?{" "}
              <a href="/login" className="font-medium text-primary underline underline-offset-4">
                Log in
              </a>
            </p>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export default function ApplyPage() {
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
            A one-time {REGISTRATION_FEE_LABEL} administrative &amp; certificate fee gets your registration moving —
            training itself stays free, as part of our commitment to training 1,000 people.
          </p>
          <ol className="mt-10 space-y-5">
            {STEPS.map((step, i) => (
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
          <ApplyForm />
        </Suspense>
      </div>
    </main>
  );
}
