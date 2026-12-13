import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";

import { AppHeader } from "@/components/layout/AppHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { TextField } from "@/components/ui/TextField";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

const nameSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100, "Name is too long"),
});
type NameValues = z.infer<typeof nameSchema>;

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: z.string().min(8, "Use at least 8 characters").max(128, "Password is too long"),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { message: "Passwords do not match", path: ["confirm"] });
type PasswordValues = z.infer<typeof passwordSchema>;

function NameForm() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<NameValues>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: user?.name ?? "" },
  });

  const onSubmit = handleSubmit(async ({ name }) => {
    setError(null);
    setSaved(false);
    try {
      const updated = await api.account.updateName(name);
      setUser(updated);
      reset({ name: updated.name });
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your name");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="mt-4 space-y-4">
      {error && <Alert>{error}</Alert>}
      {saved && <Alert kind="success">Name updated.</Alert>}
      <TextField label="Name" autoComplete="name" error={errors.name?.message} {...register("name")} />
      <p className="text-sm text-slate-500">Email: {user?.email}</p>
      <Button type="submit" disabled={isSubmitting || !isDirty}>
        {isSubmitting ? "Saving…" : "Save name"}
      </Button>
    </form>
  );
}

function PasswordForm() {
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) });

  const onSubmit = handleSubmit(async ({ current, next }) => {
    setError(null);
    setSaved(false);
    try {
      await api.account.changePassword(current, next);
      reset();
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change your password");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="mt-4 space-y-4">
      {error && <Alert>{error}</Alert>}
      {saved && (
        <Alert kind="success">Password changed. Your other devices have been signed out.</Alert>
      )}
      <TextField
        label="Current password"
        type="password"
        autoComplete="current-password"
        error={errors.current?.message}
        {...register("current")}
      />
      <TextField
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.next?.message}
        {...register("next")}
      />
      <TextField
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        error={errors.confirm?.message}
        {...register("confirm")}
      />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Changing…" : "Change password"}
      </Button>
    </form>
  );
}

export default function AccountSettingsPage() {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main>
        <Container className="max-w-3xl py-10">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft aria-hidden className="h-4 w-4" />
            Back to dashboard
          </Link>
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">Account settings</h1>

          <section aria-labelledby="profile-heading" className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 id="profile-heading" className="text-lg font-semibold text-slate-900">
              Profile
            </h2>
            <NameForm />
          </section>

          <section aria-labelledby="password-heading" className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 id="password-heading" className="text-lg font-semibold text-slate-900">
              Password
            </h2>
            <PasswordForm />
          </section>
        </Container>
      </main>
    </div>
  );
}
