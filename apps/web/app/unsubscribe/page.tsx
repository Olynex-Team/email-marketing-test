"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";

function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleUnsubscribe = async () => {
    if (!token) return;

    setStatus("loading");
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/unsubscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to unsubscribe");
      }

      setStatus("success");
    } catch (error: any) {
      setStatus("error");
      setErrorMessage(error.message || "An unexpected error occurred.");
    }
  };

  if (!token) {
    return (
      <div className="text-center py-8">
        <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
        <h2 className="text-xl font-bold mb-2">Invalid Link</h2>
        <p className="text-muted-foreground">This unsubscribe link is missing or invalid.</p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="text-center py-8">
        <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold mb-2">Unsubscribed Successfully</h2>
        <p className="text-muted-foreground">
          You have been removed from this mailing list and will no longer receive these emails.
        </p>
      </div>
    );
  }

  return (
    <div className="text-center py-6">
      <h2 className="text-xl font-bold mb-4">Unsubscribe</h2>
      <p className="text-muted-foreground mb-8">
        Are you sure you want to unsubscribe? You will no longer receive marketing emails from this sender.
      </p>

      {status === "error" && (
        <div className="bg-destructive/10 text-destructive p-3 rounded-md mb-6 text-sm">
          {errorMessage}
        </div>
      )}

      <Button
        size="lg"
        onClick={handleUnsubscribe}
        disabled={status === "loading"}
        className="w-full sm:w-auto"
      >
        {status === "loading" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Confirm Unsubscribe
      </Button>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardContent className="pt-6">
          <Suspense fallback={<div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
            <UnsubscribeContent />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
