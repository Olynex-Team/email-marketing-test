"use client";

import { useState } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import { apiFetch } from "../../../lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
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
      setMessage("If an account exists, a reset link has been sent to your email.");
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
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Forgot Password</h1>
          <p>Enter your email to receive a password reset link</p>
        </div>

        {status === "error" && message && <div className="form-error">{message}</div>}
        {status === "success" && message && <div className="form-success">{message}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={status === "success"}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={status === "loading" || status === "success"}
          >
            <Send size={20} />
            {status === "loading" ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Remembered your password? <Link href="/login">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
