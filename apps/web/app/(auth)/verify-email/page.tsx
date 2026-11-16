"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { apiFetch } from "../../../lib/api";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { AuthShell } from "../../../components/layout/AuthShell";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  );
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("No verification token found.");
      return;
    }

    const verify = async () => {
      try {
        await apiFetch("/auth/verify-email", {
          method: "POST",
          body: JSON.stringify({ token }),
        });
        setStatus("success");
        setMessage("Your email has been successfully verified!");
      } catch (err: unknown) {
        setStatus("error");
        if (err instanceof Error) {
          setMessage(err.message || "Failed to verify email");
        } else {
          setMessage("Failed to verify email. The link may be expired.");
        }
      }
    };

    verify();
  }, [token]);

  return (
    <AuthShell>
      <Card className="text-center shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold tracking-tight">
            Email Verification
          </CardTitle>
          <CardDescription>
            {status === "loading"
              ? "Validating your email confirmation link..."
              : status === "success"
                ? "Account verification complete."
                : "Verification could not be completed."}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col items-center gap-5">
          <div className="flex justify-center">
            {status === "loading" && (
              <Loader2 className="size-10 animate-spin text-primary" />
            )}
            {status === "success" && (
              <CheckCircle2 className="size-10 text-success" />
            )}
            {status === "error" && (
              <XCircle className="size-10 text-destructive" />
            )}
          </div>

          {status === "success" && message && (
            <div className="w-full rounded-lg border border-success/20 bg-success-subtle p-3 text-sm text-success-text">
              {message}
            </div>
          )}

          {status === "error" && message && (
            <div className="w-full rounded-lg border border-destructive/20 bg-destructive-subtle p-3 text-sm text-destructive-text">
              {message}
            </div>
          )}

          {status !== "loading" && (
            <Button asChild className="w-full">
              <Link href="/login">Continue to Login</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <AuthShell>
          <Card className="flex flex-col items-center p-6 text-sm text-muted-foreground">
            <Loader2 className="mb-3 size-8 animate-spin text-primary" />
            <p>Loading...</p>
          </Card>
        </AuthShell>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
