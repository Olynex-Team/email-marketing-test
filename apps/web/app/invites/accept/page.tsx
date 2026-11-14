"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { acceptWorkspaceInvite } from "../../../lib/actions/workspaces";

function AcceptInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  );
  const [message, setMessage] = useState(
    "Verifying your workspace invitation...",
  );
  const [workspaceName, setWorkspaceName] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Invitation token is missing from this link.");
      return;
    }

    let cancelled = false;
    acceptWorkspaceInvite(token).then((res) => {
      if (cancelled) return;
      if (res.success && res.data) {
        setStatus("success");
        setWorkspaceName(res.data.workspaceName);
        setMessage(
          `You have joined ${res.data.workspaceName} as ${res.data.role}.`,
        );
        setTimeout(() => {
          router.push("/dashboard");
          router.refresh();
        }, 1800);
      } else {
        setStatus("error");
        setMessage(
          res.error ||
            "Unable to accept invitation. Ensure you are signed in with the invited email address.",
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, [token, router]);

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-4 bg-muted/20">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-3">
            {status === "loading" && (
              <Loader2 className="h-10 w-10 text-primary animate-spin" />
            )}
            {status === "success" && (
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
            )}
            {status === "error" && (
              <AlertCircle className="h-10 w-10 text-destructive" />
            )}
          </div>
          <CardTitle>
            {status === "loading"
              ? "Accepting Invitation"
              : status === "success"
                ? `Welcome to ${workspaceName || "the Workspace"}`
                : "Invitation Error"}
          </CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent />
        <CardFooter className="flex justify-center gap-3">
          {status === "success" ? (
            <Button asChild>
              <Link href="/dashboard">Go to Dashboard</Link>
            </Button>
          ) : status === "error" ? (
            <>
              <Button variant="outline" asChild>
                <Link href="/login">Sign In</Link>
              </Button>
              <Button asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            </>
          ) : null}
        </CardFooter>
      </Card>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
