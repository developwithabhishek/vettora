"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FormAlert } from "@/components/form-alert";

const ROLE_OPTIONS = [
  { value: "candidate", label: "Candidate", hint: "I'm looking for a job" },
  { value: "hr", label: "HR", hint: "I hire for a company" },
] as const;

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);

  if (state?.message) {
    return (
      <div className="grid gap-4">
        <FormAlert kind="success">{state.message}</FormAlert>
        <Link href="/login" className="text-center text-sm font-medium text-primary hover:underline">
          Go to log in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-4">
      {state?.error && <FormAlert kind="error">{state.error}</FormAlert>}

      <div className="grid gap-2">
        <Label htmlFor="full_name">Full name</Label>
        <Input
          id="full_name"
          name="full_name"
          autoComplete="name"
          required
          defaultValue={state?.fields?.full_name}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state?.fields?.email}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <p className="text-xs text-muted-foreground">At least 8 characters.</p>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">I am signing up as</legend>
        <RadioGroup
          name="role"
          defaultValue={state?.fields?.role || "candidate"}
          className="grid-cols-2"
        >
          {ROLE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-3 transition-colors hover:bg-muted has-data-checked:border-primary has-data-checked:bg-primary/10"
            >
              <RadioGroupItem value={option.value} className="mt-0.5" />
              <span className="grid gap-0.5">
                <span className="text-sm font-medium">{option.label}</span>
                <span className="text-xs text-muted-foreground">{option.hint}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
      </fieldset>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
