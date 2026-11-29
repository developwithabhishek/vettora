import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "./login-form";
import { LoginMonsters } from "./login-monsters";
import { LoginWaves } from "./login-waves";
import { Octopus } from "./octopus";

export const metadata: Metadata = { title: "Log in · Vettora" };

export default function LoginPage() {
  return (
    <>
      <LoginWaves />
      <LoginMonsters>
        <Octopus />
      </LoginMonsters>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Log in</CardTitle>
          <CardDescription>Welcome back. Enter your details to continue.</CardDescription>
        </CardHeader>
        <CardContent>
          {/* useSearchParams reads request data, so it needs a Suspense boundary. */}
          <Suspense>
            <LoginForm />
          </Suspense>
        </CardContent>
      </Card>
    </>
  );
}
