import React from "react";
import Link from "next/link";
import { CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";

const API_URL =
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api";

async function verifyConfirmationToken(token: string): Promise<{
  ok: boolean;
  message: string;
  redirectUrl?: string | null;
}> {
  try {
    const res = await fetch(
      `${API_URL}/public/forms/confirm?token=${encodeURIComponent(token)}`,
      {
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      },
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        message:
          json?.message ||
          json?.error?.message ||
          "Confirmation link is invalid or has expired.",
      };
    }
    const payload = json?.data ?? json;
    return {
      ok: true,
      message:
        payload?.message ||
        "Your email address has been confirmed and your subscription is now active.",
      redirectUrl: payload?.redirectUrl ?? null,
    };
  } catch {
    return {
      ok: false,
      message: "Unable to verify confirmation token right now.",
    };
  }
}

export default async function FormConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  const result = token
    ? await verifyConfirmationToken(token)
    : {
        ok: false,
        message: "Missing subscription confirmation token.",
        redirectUrl: null,
      };

  return (
    <main className="flex min-h-screen items-center justify-center p-4 bg-muted/20">
      <Card className="w-full max-w-md text-center shadow-lg">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            {result.ok ? (
              <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            ) : (
              <AlertCircle className="h-7 w-7 text-destructive" />
            )}
          </div>
          <CardTitle className="text-xl">
            {result.ok ? "Subscription Confirmed" : "Confirmation Failed"}
          </CardTitle>
          <CardDescription className="text-sm">
            {result.message}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center gap-3 pb-6">
          {result.redirectUrl ? (
            <Button asChild>
              <a href={result.redirectUrl}>
                Continue <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link href="/">Return Home</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
