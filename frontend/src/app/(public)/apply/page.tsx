"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, GraduationCap, Layers, UserPlus } from "lucide-react";
import { listTrainings } from "@/lib/api/trainings";
import { createApplication } from "@/lib/api/applications";
import { ApiError } from "@/lib/api/client";
import { applySchema, type ApplyFormValues } from "@/lib/validation/applications";
import { useAuthStore } from "@/lib/store/auth-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Reveal } from "@/components/motion/reveal";

const FIELD_CLASS =
  "w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const STEPS = [
  { icon: UserPlus, title: "Apply", body: "Choose a training and tell us why you want in." },
  { icon: ClipboardCheck, title: "Assessment", body: "Take a timed entrance test that measures your level." },
  { icon: Layers, title: "Placement", body: "Join a beginner, intermediate or advanced class." },
  { icon: GraduationCap, title: "Certification", body: "Complete the program and certify for a token fee." },
];

function ApplyForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const preselectedSlug = searchParams.get("training");
  const [formError, setFormError] = useState<{ message: string; duplicate: boolean } | null>(null);

  const { data } = useQuery({ queryKey: ["trainings"], queryFn: () => listTrainings() });
  const trainings = data?.trainings ?? [];

  const form = useForm<ApplyFormValues>({
    resolver: zodResolver(applySchema),
    defaultValues: { trainingId: "", levelSelected: "BEGINNER", motivation: "" },
  });

  // ?training=<slug> comes from the training detail page; map it to an id once trainings load.
  const preselectedId = trainings.find((t) => t.slug === preselectedSlug)?.id;
  useEffect(() => {
    if (preselectedId && !form.getValues("trainingId")) form.setValue("trainingId", preselectedId);
  }, [preselectedId, form]);

  const mutation = useMutation({
    mutationFn: createApplication,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      router.push("/dashboard/applications?applied=1");
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setFormError({ message: err.message, duplicate: err.code === "ALREADY_APPLIED" });
      } else {
        setFormError({ message: "Something went wrong. Please try again.", duplicate: false });
      }
    },
  });

  function onSubmit(values: ApplyFormValues) {
    setFormError(null);
    mutation.mutate(values);
  }

  return (
    <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.35)]">
      <CardHeader>
        <CardTitle className="text-xl">Apply for training</CardTitle>
        <CardDescription>Tell us which program fits and why you want in.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="trainingId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Training</FormLabel>
                  <FormControl>
                    <select {...field} className={`h-10 ${FIELD_CLASS}`}>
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
                      <select {...field} className={`h-10 ${FIELD_CLASS}`}>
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
                  {formError.message}
                  {formError.duplicate && (
                    <>
                      {" "}
                      <Link href="/dashboard/applications" className="font-semibold underline underline-offset-4">
                        View my applications
                      </Link>
                    </>
                  )}
                </p>
              )}
              <Button type="submit" size="lg" className="h-11 w-full rounded-full" disabled={mutation.isPending}>
                {mutation.isPending ? "Submitting…" : "Submit application"}
              </Button>
            </form>
          </Form>
      </CardContent>
    </Card>
  );
}

function ApplyGate() {
  const user = useAuthStore((s) => s.user);

  if (user && user.role !== "STUDENT") {
    return (
      <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.35)]">
        <CardHeader>
          <CardTitle className="text-xl">Applications are for student accounts</CardTitle>
          <CardDescription>
            You&apos;re signed in as staff. Review incoming applications from the admin dashboard instead.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild size="lg" className="rounded-full">
            <Link href="/admin/applications">Open applications</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!user) {
    return (
      <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.35)]">
        <CardHeader>
          <CardTitle className="text-xl">Create an account to apply</CardTitle>
          <CardDescription>
            Applications are tied to your Gomnitech account so you can track status and take the entrance assessment.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="rounded-full">
            <Link href="/signup">Sign up</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link href="/login">Log in</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <ApplyForm />;
}

export default function ApplyPage() {
  return (
    <main className="relative flex-1 overflow-hidden bg-surface">
      <div aria-hidden className="absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-primary/15 blur-[100px]" />
      <div className="relative mx-auto grid max-w-6xl items-start gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1fr_480px]">
        <Reveal>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Free training</p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
            Start your path into <span className="text-primary">cybersecurity</span>
          </h1>
          <p className="mt-5 max-w-lg text-muted-foreground sm:text-lg">
            Our goal is to train 1,000 individuals, equipping them with practical skills, mentorship, and a clear
            pathway into the tech industry.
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
          <ApplyGate />
        </Suspense>
      </div>
    </main>
  );
}
