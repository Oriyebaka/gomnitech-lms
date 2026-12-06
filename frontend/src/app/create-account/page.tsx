"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { createAccountSchema, type CreateAccountFormValues } from "@/lib/validation/registrations";
import { redeemInvite } from "@/lib/api/registrations";
import { ApiError } from "@/lib/api/client";
import { useAuthStore } from "@/lib/store/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AuthShell } from "@/components/auth-shell";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

function CreateAccountForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const setAuth = useAuthStore((s) => s.setAuth);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CreateAccountFormValues>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const mutation = useMutation({
    mutationFn: redeemInvite,
    onSuccess: ({ token: authToken, user }) => {
      setAuth(authToken, user);
      router.push("/dashboard");
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    },
  });

  function onSubmit(values: CreateAccountFormValues) {
    if (!token) return;
    setFormError(null);
    mutation.mutate({ token, password: values.password });
  }

  if (!token) {
    return (
      <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]">
        <CardHeader>
          <CardTitle>Invalid link</CardTitle>
          <CardDescription>
            This account-creation link is missing its token. Use the link from your registration email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/apply" className="text-sm text-primary underline underline-offset-4">
            Start a new application
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full rounded-3xl shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]">
      <CardHeader>
        <CardTitle>Verify your email &amp; set a password</CardTitle>
        <CardDescription>This confirms your email address and creates your Gomnitech account.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" {...field} />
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
                    <Input type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {formError && <p className="text-sm text-destructive">{formError}</p>}
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? "Creating account…" : "Create account"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export default function CreateAccountPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <CreateAccountForm />
      </Suspense>
    </AuthShell>
  );
}
