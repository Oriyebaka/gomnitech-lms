"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { updateProfile, changePassword } from "@/lib/api/auth";
import { useAuthStore } from "@/lib/store/auth-store";
import { ApiError } from "@/lib/api/client";
import {
  profileFormSchema,
  changePasswordFormSchema,
  type ProfileFormValues,
  type ChangePasswordFormValues,
} from "@/lib/validation/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";

function SavedNotice({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700">
      <CheckCircle2 className="h-4 w-4" />
      {children}
    </p>
  );
}

function ProfileCard() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const setAuth = useAuthStore((s) => s.setAuth);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { name: user?.name ?? "", phone: user?.phone ?? "" },
  });

  // RequireAuth's own `me()` fetch can resolve and update the store's `user` a tick
  // after this form has already mounted with whatever was in the persisted store at
  // that moment — defaultValues only apply once, so without this the form can show a
  // stale name/phone until the next manual edit.
  useEffect(() => {
    form.reset({ name: user?.name ?? "", phone: user?.phone ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.name, user?.phone]);

  const mutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (data) => {
      if (token) setAuth(token, data.user);
      setFormError(null);
      setSaved(true);
    },
    onError: (err) => {
      setSaved(false);
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    },
  });

  function onSubmit(values: ProfileFormValues) {
    setSaved(false);
    mutation.mutate({ name: values.name, phone: values.phone || undefined });
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Your name and phone number, as the team will see them.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="profile-email">Email</Label>
              <Input id="profile-email" value={user?.email ?? ""} disabled />
            </div>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full name</FormLabel>
                  <FormControl>
                    <Input autoComplete="name" {...field} />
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
                  <FormLabel>Phone (optional)</FormLabel>
                  <FormControl>
                    <Input type="tel" autoComplete="tel" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {formError && <p className="text-sm text-destructive">{formError}</p>}
            {saved && <SavedNotice>Profile updated.</SavedNotice>}
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save changes"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

function ChangePasswordCard() {
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmNewPassword: "" },
  });

  const mutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      // form.reset() below also fires the watch subscriber just below (it clears
      // `saved` on any value change, including a programmatic reset) — so reset
      // first and set `saved` last, or the success notice it's meant to show
      // gets wiped out in the same batch before it's ever seen.
      form.reset();
      setFormError(null);
      setSaved(true);
    },
    onError: (err) => {
      setSaved(false);
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    },
  });

  // Clear the "saved" notice the moment the user starts typing again.
  useEffect(() => {
    const sub = form.watch(() => setSaved(false));
    return () => sub.unsubscribe();
  }, [form]);

  function onSubmit(values: ChangePasswordFormValues) {
    setSaved(false);
    mutation.mutate({ currentPassword: values.currentPassword, newPassword: values.newPassword });
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>Choose a new password of at least 8 characters.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="currentPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Current password</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="current-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmNewPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm new password</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {formError && <p className="text-sm text-destructive">{formError}</p>}
            {saved && <SavedNotice>Password updated.</SavedNotice>}
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Updating…" : "Update password"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Profile</h2>
        <p className="mt-1 text-sm text-muted-foreground">Manage your account details and password.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileCard />
        <ChangePasswordCard />
      </div>
    </div>
  );
}
