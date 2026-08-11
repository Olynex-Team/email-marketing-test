"use client";

import { useState } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import { apiFetch } from "../../../lib/api";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setMessage(null);

    try {
      await apiFetch("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setStatus("success");
      setMessage(
        "If an account exists, a reset link has been sent to your email.",
      );
    } catch (err: unknown) {
      setStatus("error");
      if (err instanceof Error) {
        setMessage(err.message || "Failed to process request");
      } else {
        setMessage("Failed to process request");
      }
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold">Forgot Password</CardTitle>
          <CardDescription>
            Enter your email to receive a password reset link
          </CardDescription>
        </CardHeader>
        <CardContent>
          {status === "error" && message && (
            <div className="mb-4 rounded-md bg-destructive/15 p-3 text-base text-destructive">
              {message}
            </div>
          )}
          {status === "success" && message && (
            <div className="mb-4 rounded-md bg-green-500/15 p-3 text-base text-green-600 dark:text-green-400">
              {message}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={status === "success"}
              />
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={status === "loading" || status === "success"}
            >
              <Send className="mr-2 h-4 w-4" />
              {status === "loading" ? "Sending..." : "Send Reset Link"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col space-y-2 text-base text-muted-foreground">
          <div className="text-center">
            Remembered your password?{" "}
            <Link
              href="/login"
              className="text-primary hover:underline font-medium"
            >
              Log in
            </Link>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
