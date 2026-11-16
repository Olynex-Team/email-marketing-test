"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Key,
  Plus,
  Copy,
  Check,
  RotateCw,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  Search,
  Clock,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Checkbox } from "@repo/ui/components/checkbox";
import { Badge } from "@repo/ui/components/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@repo/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@repo/ui/components/dialog";
import {
  createApiKey,
  revokeApiKey,
  rotateApiKey,
  type ApiKeyItem,
  type ApiKeyCreatedResult,
} from "../../../../lib/actions/api-keys";
import type { ApiKeyScope } from "@repo/validation";

interface ApiKeysClientProps {
  initialKeys: ApiKeyItem[];
  total: number;
  currentPage: number;
  totalPages: number;
  availableScopes: ApiKeyScope[];
}

const SCOPE_GROUPS: { name: string; scopes: ApiKeyScope[] }[] = [
  {
    name: "Audience & Contacts",
    scopes: [
      "contacts:read",
      "contacts:write",
      "lists:read",
      "lists:write",
      "tags:read",
      "tags:write",
      "segments:read",
    ],
  },
  {
    name: "Campaigns & Templates",
    scopes: ["campaigns:read", "campaigns:write", "templates:read"],
  },
  {
    name: "Forms & Landing Pages",
    scopes: [
      "forms:read",
      "forms:write",
      "landing_pages:read",
      "landing_pages:write",
    ],
  },
  {
    name: "Analytics & Tracking",
    scopes: ["reports:read", "tracking:read"],
  },
  {
    name: "Transactional Email",
    scopes: ["emails:send"],
  },
];

export function ApiKeysClient({
  initialKeys,
  availableScopes,
}: ApiKeysClientProps) {
  const router = useRouter();
  const [keys, setKeys] = useState<ApiKeyItem[]>(initialKeys);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "REVOKED" | "EXPIRED"
  >("ALL");

  // Creation State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<ApiKeyScope[]>([
    "contacts:read",
    "contacts:write",
  ]);
  const [expiryOption, setExpiryOption] = useState<
    "never" | "30" | "90" | "365"
  >("never");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // One-time Revealed Secret Modal State
  const [revealedKey, setRevealedKey] = useState<ApiKeyCreatedResult | null>(
    null,
  );
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [showPlainSecret, setShowPlainSecret] = useState(false);

  // Rotation State
  const [keyToRotate, setKeyToRotate] = useState<ApiKeyItem | null>(null);
  const [rotateExpiryDays, setRotateExpiryDays] = useState<number | undefined>(
    undefined,
  );

  // Revocation State
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKeyItem | null>(null);

  // Copied Prefix State
  const [copiedPrefixId, setCopiedPrefixId] = useState<string | null>(null);

  const filteredKeys = keys.filter((k) => {
    const matchesSearch =
      k.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      k.keyPrefix.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || k.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim()) {
      setErrorMsg("Key name is required");
      return;
    }
    if (selectedScopes.length === 0) {
      setErrorMsg("At least one scope must be selected");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      let expiresAt: string | null = null;
      if (expiryOption !== "never") {
        const days = parseInt(expiryOption, 10);
        expiresAt = new Date(
          Date.now() + days * 24 * 60 * 60 * 1000,
        ).toISOString();
      }

      const result = await createApiKey({
        name: keyName.trim(),
        scopes: selectedScopes,
        expiresAt,
      });

      setRevealedKey(result);
      setIsCreateOpen(false);
      setKeyName("");
      setSelectedScopes(["contacts:read", "contacts:write"]);
      setExpiryOption("never");

      // Update local state
      setKeys((prev) => [
        {
          id: result.id,
          name: result.name,
          keyPrefix: result.keyPrefix,
          scopes: result.scopes,
          status: "ACTIVE",
          lastUsedAt: null,
          expiresAt: result.expiresAt,
          createdAt: result.createdAt,
          updatedAt: result.createdAt,
          revokedAt: null,
          createdById: null,
        },
        ...prev,
      ]);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create API key");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRotateKey = async () => {
    if (!keyToRotate) return;
    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      const result = await rotateApiKey(keyToRotate.id, {
        expiresInDays: rotateExpiryDays,
      });

      setRevealedKey(result);
      setKeyToRotate(null);

      // Update local list
      setKeys((prev) =>
        prev
          .map((k) =>
            k.id === keyToRotate.id
              ? {
                  ...k,
                  status: "REVOKED" as const,
                  revokedAt: new Date().toISOString(),
                }
              : k,
          )
          .concat([
            {
              id: result.id,
              name: result.name,
              keyPrefix: result.keyPrefix,
              scopes: result.scopes,
              status: "ACTIVE" as const,
              lastUsedAt: null,
              expiresAt: result.expiresAt,
              createdAt: result.createdAt,
              updatedAt: result.createdAt,
              revokedAt: null,
              createdById: null,
            },
          ]),
      );
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to rotate API key");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevokeKey = async () => {
    if (!keyToRevoke) return;
    try {
      setIsSubmitting(true);
      await revokeApiKey(keyToRevoke.id);
      setKeys((prev) =>
        prev.map((k) =>
          k.id === keyToRevoke.id
            ? {
                ...k,
                status: "REVOKED" as const,
                revokedAt: new Date().toISOString(),
              }
            : k,
        ),
      );

      setKeyToRevoke(null);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to revoke API key");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopySecret = async (secret: string) => {
    await navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2500);
  };

  const handleCopyPrefix = async (prefix: string, id: string) => {
    await navigator.clipboard.writeText(prefix);
    setCopiedPrefixId(id);
    setTimeout(() => setCopiedPrefixId(null), 2000);
  };

  const toggleScope = (scope: ApiKeyScope) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );
  };

  const selectAllScopes = () => {
    setSelectedScopes([...availableScopes]);
  };

  const clearAllScopes = () => {
    setSelectedScopes([]);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner & Action */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card border border-border rounded-xl p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Key className="h-6 w-6 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">API Keys</h2>
          </div>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            API keys allow external applications and scripts to securely
            interact with the Public API (v1). All requests must include the API
            key in the{" "}
            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">
              Authorization: Bearer &lt;TOKEN&gt;
            </code>{" "}
            header.
          </p>
        </div>
        <Button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Create New API Key
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search keys by name or prefix..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          {(["ALL", "ACTIVE", "REVOKED", "EXPIRED"] as const).map((status) => (
            <Button
              key={status}
              variant={statusFilter === status ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter(status)}
              className="text-xs"
            >
              {status}
            </Button>
          ))}
        </div>
      </div>

      {/* API Keys List */}
      {filteredKeys.length === 0 ? (
        <Card className="p-12 text-center">
          <Key className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground">
            No API keys found
          </h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            {searchTerm || statusFilter !== "ALL"
              ? "No API keys matched your filter criteria."
              : "Create your first API key to start integrating your applications with the Public API."}
          </p>
          {!searchTerm && statusFilter === "ALL" && (
            <Button onClick={() => setIsCreateOpen(true)} className="mt-4">
              <Plus className="h-4 w-4 mr-2" />
              Create API Key
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredKeys.map((key) => (
            <Card
              key={key.id}
              className="overflow-hidden border border-border/80 hover:border-primary/40 transition-colors"
            >
              <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-base font-semibold text-foreground">
                      {key.name}
                    </h3>
                    <Badge
                      variant={
                        key.status === "ACTIVE"
                          ? "default"
                          : key.status === "REVOKED"
                            ? "destructive"
                            : "secondary"
                      }
                      className="text-xs uppercase"
                    >
                      {key.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground font-mono">
                    <div className="flex items-center gap-1.5 bg-muted/60 px-2.5 py-1 rounded-md border border-border">
                      <span>{key.keyPrefix}</span>
                      <button
                        onClick={() => handleCopyPrefix(key.keyPrefix, key.id)}
                        className="text-muted-foreground hover:text-foreground transition-colors ml-1"
                        title="Copy Key Prefix"
                      >
                        {copiedPrefixId === key.id ? (
                          <Check className="h-3.5 w-3.5 text-green-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      <span>
                        Created: {new Date(key.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {key.expiresAt && (
                      <div className="flex items-center gap-1 text-amber-500">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>
                          Expires:{" "}
                          {new Date(key.expiresAt).toLocaleDateString()}
                        </span>
                      </div>
                    )}

                    {key.lastUsedAt ? (
                      <div className="flex items-center gap-1 text-primary">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          Last used:{" "}
                          {new Date(key.lastUsedAt).toLocaleDateString()}
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground/70">
                        Never used
                      </span>
                    )}
                  </div>

                  {/* Scopes Badges */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {key.scopes.map((scope) => (
                      <Badge
                        key={scope}
                        variant="info"
                        className="font-mono"
                      >
                        {scope}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 self-end md:self-center">
                  {key.status === "ACTIVE" && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setKeyToRotate(key)}
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        Rotate
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setKeyToRevoke(key)}
                        className="flex items-center gap-1.5 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Revoke
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Key Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New API Key</DialogTitle>
            <DialogDescription>
              Generate a high-entropy secret key for authenticating with the
              Public API (v1).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateKey} className="space-y-6 pt-2">
            {errorMsg && (
              <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Key Name
              </label>
              <Input
                placeholder="e.g. Production Backend, Zapier Integration, Mobile App"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Expiration
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { value: "never", label: "Never" },
                  { value: "30", label: "30 Days" },
                  { value: "90", label: "90 Days" },
                  { value: "365", label: "1 Year" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setExpiryOption(opt.value as any)}
                    className={`py-2 px-3 text-xs font-medium rounded-lg border text-center transition-colors ${
                      expiryOption === opt.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">
                  Permissions (Scopes)
                </label>
                <div className="space-x-2 text-xs">
                  <button
                    type="button"
                    onClick={selectAllScopes}
                    className="text-primary hover:underline"
                  >
                    Select All
                  </button>
                  <span className="text-muted-foreground">|</span>
                  <button
                    type="button"
                    onClick={clearAllScopes}
                    className="text-muted-foreground hover:underline"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="space-y-4 max-h-64 overflow-y-auto p-3 bg-muted/40 rounded-lg border border-border">
                {SCOPE_GROUPS.map((group) => (
                  <div key={group.name} className="space-y-2">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {group.name}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {group.scopes.map((scope) => {
                        const isSelected = selectedScopes.includes(scope);
                        const checkboxId = `api-key-scope-${scope}`;
                        return (
                          <label
                            key={scope}
                            htmlFor={checkboxId}
                            className={`flex items-center gap-2 p-2 rounded border text-xs cursor-pointer transition-colors ${
                              isSelected
                                ? "border-primary/50 bg-primary/5 text-foreground font-medium"
                                : "border-border bg-card text-muted-foreground hover:bg-muted"
                            }`}
                          >
                            <Checkbox
                              id={checkboxId}
                              checked={isSelected}
                              onCheckedChange={() => toggleScope(scope)}
                            />
                            <span>{scope}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Generating..." : "Generate API Key"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* One-Time Secret Key Reveal Modal */}
      {revealedKey && (
        <Dialog open={true} onOpenChange={() => setRevealedKey(null)}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <div className="flex items-center gap-2 text-green-500 mb-1">
                <ShieldCheck className="h-6 w-6" />
                <DialogTitle className="text-lg">
                  API Key Generated Successfully
                </DialogTitle>
              </div>
              <DialogDescription>
                Please save your secret API key now. For security purposes, it
                will <strong>never be shown again</strong>.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-600 dark:text-amber-400 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Store this key securely in your environment variables or
                  secret manager. If you lose this key, you will need to rotate
                  or generate a new one.
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Secret Token
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Input
                      readOnly
                      type={showPlainSecret ? "text" : "password"}
                      value={revealedKey.secretKey}
                      className="font-mono text-xs pr-10 bg-muted/60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPlainSecret(!showPlainSecret)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPlainSecret ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <Button
                    type="button"
                    onClick={() => handleCopySecret(revealedKey.secretKey)}
                    className="flex items-center gap-1.5 shrink-0"
                  >
                    {copiedSecret ? (
                      <>
                        <Check className="h-4 w-4 text-green-400" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy Key
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="p-3 bg-muted/40 rounded-lg border border-border space-y-1 text-xs text-muted-foreground">
                <div>
                  <strong>Key Name:</strong> {revealedKey.name}
                </div>
                <div>
                  <strong>Key Prefix:</strong> {revealedKey.keyPrefix}
                </div>
                <div>
                  <strong>Scopes:</strong> {revealedKey.scopes.join(", ")}
                </div>
                {revealedKey.expiresAt && (
                  <div>
                    <strong>Expires:</strong>{" "}
                    {new Date(revealedKey.expiresAt).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button onClick={() => setRevealedKey(null)}>
                I have saved my API key
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Rotate Key Confirmation Dialog */}
      <Dialog open={!!keyToRotate} onOpenChange={() => setKeyToRotate(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Rotate API Key</DialogTitle>
            <DialogDescription>
              Rotating <strong>&quot;{keyToRotate?.name}&quot;</strong> will
              generate a new secret token with the same scopes. The old token
              will be immediately revoked.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-600 dark:text-amber-400 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Any applications currently using the old key will stop working
                until updated with the new token.
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground">
                New Expiration (Optional)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: undefined, label: "Keep Same" },
                  { value: 30, label: "30 Days" },
                  { value: 90, label: "90 Days" },
                ].map((opt) => (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => setRotateExpiryDays(opt.value)}
                    className={`py-2 px-3 text-xs font-medium rounded-lg border text-center transition-colors ${
                      rotateExpiryDays === opt.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setKeyToRotate(null)}>
              Cancel
            </Button>
            <Button onClick={handleRotateKey} disabled={isSubmitting}>
              {isSubmitting ? "Rotating..." : "Rotate Key Now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Key Confirmation Dialog */}
      <Dialog open={!!keyToRevoke} onOpenChange={() => setKeyToRevoke(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Revoke API Key</DialogTitle>
            <DialogDescription>
              Are you sure you want to revoke{" "}
              <strong>&quot;{keyToRevoke?.name}&quot;</strong>?
            </DialogDescription>
          </DialogHeader>

          <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-xs text-destructive flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              This action cannot be undone. Any requests authenticating with
              this key will immediately receive 401 Unauthorized.
            </span>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setKeyToRevoke(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRevokeKey}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Revoking..." : "Revoke Key"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
