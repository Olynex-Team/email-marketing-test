"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, LogOut } from "lucide-react";
import { apiFetch } from "../../../lib/api";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [fullName, setFullName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await apiFetch("/auth/me");
        setUser(res.data);
        setFullName(res.data.name || "");
      } catch {
        // Redirect to login if unauthorized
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
      setMessage("Profile updated successfully");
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

  const handleLogout = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
      router.push("/login");
    } catch (err: unknown) {
      console.error("Failed to logout", err);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-layout">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
          Loading profile...
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <h2 style={{ fontSize: '1.25rem', marginBottom: '2rem' }}>Menu</h2>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <a href="#" style={{ fontWeight: 'bold' }}>Profile Settings</a>
          {/* Other links would go here per STYLE_GUIDE */}
        </nav>
      </aside>

      <main className="main-content">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.875rem' }}>Profile Settings</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Manage your account details and security.</p>
          </div>
          <button onClick={handleLogout} className="btn" style={{ width: 'auto', backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)' }}>
            <LogOut size={16} /> Logout
          </button>
        </div>

        <div style={{ maxWidth: '600px', backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-color)' }}>
          {status === "error" && message && <div className="form-error">{message}</div>}
          {status === "success" && message && <div className="form-success">{message}</div>}

          <form onSubmit={handleUpdate}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Email Address (Cannot be changed)
              </label>
              <input
                id="email"
                type="email"
                className="form-input"
                value={user?.email || ""}
                disabled
                style={{ backgroundColor: 'var(--bg-color)' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fullName">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                className="form-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <h3 style={{ marginTop: '2rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Change Password</h3>

            <div className="form-group">
              <label className="form-label" htmlFor="currentPassword">
                Current Password
              </label>
              <input
                id="currentPassword"
                type="password"
                className="form-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Required if setting a new password"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="newPassword">
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                className="form-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={status === "loading"}
              style={{ width: 'auto', marginTop: '1rem' }}
            >
              <Save size={16} />
              {status === "loading" ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
