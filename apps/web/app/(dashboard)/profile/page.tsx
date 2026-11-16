"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { apiFetch } from "../../../lib/api";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Skeleton } from "@repo/ui/components/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { PageHeader } from "../../../components/ui/PageHeader";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<{ email?: string; name?: string } | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await apiFetch("/auth/me");
        setUser(res.data);
        setFullName(res.data.name || "");
      } catch {
        router.push("/login");
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [router]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setMessage(null);

    const payload: Record<string, string> = {};
    if (fullName !== user?.name) payload.fullName = fullName;
    if (newPassword) {
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }

    if (Object.keys(payload).length === 0) {
      setStatus("idle");
      return;
    }

    try {
      const res = await apiFetch("/users/profile", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setUser(res.data);
      setStatus("success");
      setMessage("Profile updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err: unknown) {
      setStatus("error");
      if (err instanceof Error) {
        setMessage(err.message || "Failed to update profile");
      } else {
        setMessage("Failed to update profile");
      }
    }
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6 pb-10">
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-32" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 pb-10">
      <PageHeader
        title="Profile & Security"
        description="Manage your personal display name and account password."
      />

      <Card>
        <CardHeader className="border-b">
          <CardTitle>Personal Details</CardTitle>
          <CardDescription>
            Changes apply across all workspaces you belong to.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {status === "error" && message && (
            <div className="mb-4 rounded-lg border border-destructive/20 bg-destructive-subtle p-3 text-sm text-destructive-text">
              {message}
            </div>
          )}
          {status === "success" && message && (
            <div className="mb-4 rounded-lg border border-success/20 bg-success-subtle p-3 text-sm text-success-text">
              {message}
            </div>
          )}

          <form onSubmit={handleUpdate} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="bg-muted text-muted-foreground"
                />
                <p className="text-sm text-muted-foreground">
                  Email address is bound to your primary login identity.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-4 border-t border-border pt-5">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Change Password
                </h3>
                <p className="text-sm text-muted-foreground">
                  Leave blank to keep your existing password.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Required if setting a new password"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={status === "loading"}>
                <Save className="size-4" />
                {status === "loading" ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
