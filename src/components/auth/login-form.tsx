"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { loginAction } from "@/app/(auth)/login/actions";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";

const formSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  userPassword: z.string().min(1, "Password is required"),
});

type FormValues = z.infer<typeof formSchema>;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallbackUrl = searchParams.get("callbackUrl") || "";
  const callbackUrl =
    rawCallbackUrl.startsWith("/") && !rawCallbackUrl.startsWith("//")
      ? rawCallbackUrl
      : "/admin";

  const [formState, setFormState] = useState<{
    isLoading: boolean;
    errorMessage?: string;
    successMessage?: string;
  }>({
    isLoading: false,
  });

  const form = useForm<FormValues>({
    defaultValues: {
      userId: "",
      userPassword: "",
    },
    resolver: zodResolver(formSchema),
  });

  const onSubmit = async (data: FormValues) => {
    setFormState({ isLoading: true });

    try {
      const result = await loginAction(data);

      if (result.success) {
        setFormState({
          isLoading: false,
          successMessage: "Login successful! Redirecting...",
        });
        toast.success("Welcome Back", {
          description: "Login successful. Redirecting to your dashboard...",
        });
        setTimeout(() => {
          router.push(callbackUrl);
          router.refresh();
        }, 600);
      } else {
        const errorMsg = result.error || "Invalid User ID or Password.";
        setFormState({
          isLoading: false,
          errorMessage: errorMsg,
        });
        toast.error("Authentication Failed", {
          description: errorMsg,
        });
      }
    } catch {
      const errorMsg = "An error occurred while logging in. Please try again.";
      setFormState({
        isLoading: false,
        errorMessage: errorMsg,
      });
      toast.error("Login Error", {
        description: errorMsg,
      });
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-background font-sans text-foreground transition-colors duration-200">
      {/* Top Header Bar for Back to Home & Theme Toggle */}
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between p-4 sm:p-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:gap-2 sm:text-sm"
          aria-label="Back to home"
        >
          <ArrowLeft className="size-3.5 sm:size-4" />
          <span>Home</span>
        </Link>

        <ThemeToggle />
      </header>

      <div className="flex min-h-screen w-full">
        {/* Left Side: Login Form Section */}
        <div className="flex w-full flex-col items-center justify-center px-4 pt-20 pb-10 sm:p-12 lg:w-1/2">
          <div className="relative flex w-full max-w-sm flex-col items-center rounded-[2px] border border-border bg-card p-6 sm:border-transparent sm:bg-transparent sm:p-8">
            {/* Architectural Frame Accents (Desktop Only) */}
            <div className="absolute inset-x-0 top-0 w-[calc(100%+4rem)] -translate-x-8 border-t border-border max-sm:hidden" />
            <div className="absolute inset-x-0 bottom-0 w-[calc(100%+4rem)] -translate-x-8 border-b border-border max-sm:hidden" />
            <div className="absolute inset-y-0 left-0 h-[calc(100%+4rem)] -translate-y-8 border-s border-border max-sm:hidden" />
            <div className="absolute inset-y-0 right-0 h-[calc(100%+4rem)] -translate-y-8 border-e border-border max-sm:hidden" />

            <div className="absolute inset-x-0 -top-1 w-[calc(100%+3rem)] -translate-x-6 border-t border-border max-sm:hidden" />
            <div className="absolute inset-x-0 -bottom-1 w-[calc(100%+3rem)] -translate-x-6 border-b border-border max-sm:hidden" />
            <div className="absolute inset-y-0 -left-1 h-[calc(100%+3rem)] -translate-y-6 border-s border-border max-sm:hidden" />
            <div className="absolute inset-y-0 -right-1 h-[calc(100%+3rem)] -translate-y-6 border-e border-border max-sm:hidden" />

            {/* 1. Logo */}
            <Logo className="h-8 w-auto text-foreground" />

            {/* 2. Login Title */}
            <h1 className="mt-4 text-xl font-medium tracking-tight text-foreground sm:text-2xl">
              Private Office
            </h1>
            <p className="mt-1 text-center text-xs text-muted-foreground">
              Sign in to manage listings, viewings, and client inquiries
            </p>

            {/* Login Form: ONLY User ID, User Password, Submit Button */}
            <form
              className="mt-6 w-full space-y-4"
              onSubmit={form.handleSubmit(onSubmit)}
            >
              {/* 3. User ID */}
              <Controller
                control={form.control}
                name="userId"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="text-xs">User ID</FieldLabel>
                    <Input
                      aria-invalid={fieldState.invalid}
                      className="h-11 w-full text-sm sm:h-10"
                      placeholder="Enter user ID"
                      type="text"
                      autoComplete="username"
                      disabled={formState.isLoading}
                      {...field}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              {/* 4. User Password */}
              <Controller
                control={form.control}
                name="userPassword"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="text-xs">User Password</FieldLabel>
                    <Input
                      aria-invalid={fieldState.invalid}
                      className="h-11 w-full text-sm sm:h-10"
                      placeholder="Enter user password"
                      type="password"
                      autoComplete="current-password"
                      disabled={formState.isLoading}
                      {...field}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              {/* Feedback messages */}
              {formState.errorMessage && (
                <div
                  role="alert"
                  className="rounded-[4px] border border-destructive/30 bg-destructive/10 p-2.5 text-center text-xs text-destructive"
                >
                  {formState.errorMessage}
                </div>
              )}

              {formState.successMessage && (
                <div
                  role="status"
                  className="rounded-[4px] border border-success/30 bg-success/10 p-2.5 text-center text-xs text-success"
                >
                  {formState.successMessage}
                </div>
              )}

              {/* 5. Submit Button */}
              <Button
                variant="primary"
                className="mt-6 h-11 w-full cursor-pointer text-sm font-semibold disabled:opacity-50 sm:h-10"
                disabled={formState.isLoading}
                type="submit"
              >
                {formState.isLoading
                  ? "Signing in..."
                  : "Sign in to Private Office"}
              </Button>

              {/* Sample credentials helper */}
              <div className="pt-2 text-center">
                <span className="text-[11px] text-muted-foreground">
                  Demo access:{" "}
                  <code className="rounded-[2px] bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                    admin
                  </code>{" "}
                  /{" "}
                  <code className="rounded-[2px] bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                    password123
                  </code>
                </span>
              </div>
            </form>
          </div>
        </div>

        {/* Right Side: Architectural Photography */}
        <div className="relative hidden w-full grow border-l border-border bg-secondary lg:block lg:w-1/2">
          <Image
            alt="Architectural timber residence"
            className="object-cover"
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            src="/images/canadian-wooden-house.jpg"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-image-overlay/80 via-image-overlay/25 to-image-overlay/10" />
        </div>
      </div>
    </div>
  );
}

export default LoginForm;
