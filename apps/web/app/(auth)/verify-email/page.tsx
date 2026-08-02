"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, XCircle, Loader } from "lucide-react";
import { apiFetch } from "../../../lib/api";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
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
    <div className="auth-container">
      <div className="auth-card" style={{ textAlign: "center" }}>
        <div className="auth-header" style={{ marginBottom: "1rem" }}>
          <h1>Email Verification</h1>
        </div>

        <div style={{ margin: "2rem 0", display: "flex", justifyContent: "center" }}>
          {status === "loading" && <Loader size={48} className="animate-spin" color="var(--primary)" />}
          {status === "success" && <CheckCircle size={48} color="var(--success)" />}
          {status === "error" && <XCircle size={48} color="var(--danger)" />}
        </div>

        <p style={{ marginBottom: "2rem", color: "var(--text-secondary)" }}>
          {status === "loading" ? "Verifying your email..." : message}
        </p>

        {status !== "loading" && (
          <Link href="/login" className="btn btn-primary" style={{ textDecoration: "none" }}>
            Continue to Login
          </Link>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="auth-container">
        <div className="auth-card" style={{ textAlign: "center" }}>
          <Loader size={48} className="animate-spin" color="var(--primary)" />
          <p>Loading...</p>
        </div>
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
