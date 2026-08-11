"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Key, Loader2, Eye, EyeOff, AlertCircle } from "lucide-react";
import { updateEmailProvider } from "../../../../lib/actions/email-providers";
import type {
  EmailProviderT,
  EmailProviderStatus,
} from "../../../../types/email-providers";

interface EditProviderDialogProps {
  provider: EmailProviderT | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const AWS_REGIONS = [
  { value: "us-east-1", label: "US East (N. Virginia) [us-east-1]" },
  { value: "us-east-2", label: "US East (Ohio) [us-east-2]" },
  { value: "us-west-2", label: "US West (Oregon) [us-west-2]" },
  { value: "eu-west-1", label: "EU (Ireland) [eu-west-1]" },
  { value: "eu-central-1", label: "EU (Frankfurt) [eu-central-1]" },
  {
    value: "ap-southeast-1",
    label: "Asia Pacific (Singapore) [ap-southeast-1]",
  },
  { value: "ap-southeast-2", label: "Asia Pacific (Sydney) [ap-southeast-2]" },
  { value: "ap-south-1", label: "Asia Pacific (Mumbai) [ap-south-1]" },
];

export function EditProviderDialog({
  provider,
  open,
  onOpenChange,
  onSuccess,
}: EditProviderDialogProps) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<EmailProviderStatus>("ACTIVE");
  const [isDefault, setIsDefault] = useState(false);
  const [replaceCredentials, setReplaceCredentials] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // AWS SES
  const [sesRegion, setSesRegion] = useState("us-east-1");
  const [sesAccessKeyId, setSesAccessKeyId] = useState("");
  const [sesSecretAccessKey, setSesSecretAccessKey] = useState("");
  const [sesConfigurationSet, setSesConfigurationSet] = useState("");

  // SMTP
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpUsername, setSmtpUsername] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpIgnoreTls, setSmtpIgnoreTls] = useState(false);

  useEffect(() => {
    if (provider) {
      setName(provider.name);
      setStatus(provider.status);
      setIsDefault(provider.isDefault);
      setReplaceCredentials(false);
      setError(null);

      if (provider.type === "AWS_SES") {
        const creds = provider.credentials as any;
        setSesRegion(creds?.region || "us-east-1");
        setSesAccessKeyId(creds?.accessKeyId || "");
        setSesSecretAccessKey("");
        setSesConfigurationSet(creds?.configurationSet || "");
      } else {
        const creds = provider.credentials as any;
        setSmtpHost(creds?.host || "");
        setSmtpPort(creds?.port || 587);
        setSmtpUsername(creds?.username || "");
        setSmtpPassword("");
        setSmtpSecure(creds?.secure || false);
        setSmtpIgnoreTls(creds?.ignoreTls || false);
      }
    }
  }, [provider]);

  if (!provider) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const updateData: any = {
      name: name.trim(),
      status,
      isDefault,
    };

    if (replaceCredentials) {
      if (provider.type === "AWS_SES") {
        if (
          !sesRegion ||
          !sesAccessKeyId.trim() ||
          !sesSecretAccessKey.trim()
        ) {
          setError("Please provide all required AWS SES credentials.");
          setIsLoading(false);
          return;
        }
        updateData.credentials = {
          region: sesRegion,
          accessKeyId: sesAccessKeyId.trim(),
          secretAccessKey: sesSecretAccessKey.trim(),
          configurationSet: sesConfigurationSet.trim() || undefined,
        };
      } else {
        if (
          !smtpHost.trim() ||
          !smtpPort ||
          !smtpUsername.trim() ||
          !smtpPassword
        ) {
          setError("Please provide all required SMTP credentials.");
          setIsLoading(false);
          return;
        }
        updateData.credentials = {
          host: smtpHost.trim(),
          port: Number(smtpPort),
          username: smtpUsername.trim(),
          password: smtpPassword,
          secure: smtpSecure,
          ignoreTls: smtpIgnoreTls,
        };
      }
    }

    const res = await updateEmailProvider(provider.id, updateData);
    setIsLoading(false);

    if (res.success) {
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } else {
      setError(res.error || "Failed to update email provider");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle>Edit Email Provider</DialogTitle>
          <DialogDescription>
            Update details and configuration for{" "}
            <strong>{provider.name}</strong>.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-base text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="editName" className="text-sm font-semibold">
              Provider Name
            </Label>
            <Input
              id="editName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="editStatus" className="text-sm font-semibold">
              Status
            </Label>
            <select
              id="editStatus"
              value={status}
              onChange={(e) => setStatus(e.target.value as EmailProviderStatus)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="DISABLED">DISABLED</option>
            </select>
          </div>

          <div className="rounded-lg border p-3 bg-muted/30 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Key className="h-4 w-4 text-primary" />
                <span>Replace Credentials</span>
              </div>
              <button
                type="button"
                onClick={() => setReplaceCredentials(!replaceCredentials)}
                className="text-sm text-primary hover:underline font-medium"
              >
                {replaceCredentials
                  ? "Cancel replacement"
                  : "Update credentials"}
              </button>
            </div>

            {replaceCredentials && (
              <div className="space-y-3 pt-2 border-t">
                {provider.type === "AWS_SES" ? (
                  <>
                    <div className="space-y-1">
                      <Label htmlFor="editSesRegion" className="text-sm">
                        AWS Region
                      </Label>
                      <select
                        id="editSesRegion"
                        value={sesRegion}
                        onChange={(e) => setSesRegion(e.target.value)}
                        className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 text-sm"
                      >
                        {AWS_REGIONS.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="editAccessKeyId" className="text-sm">
                        Access Key ID
                      </Label>
                      <Input
                        id="editAccessKeyId"
                        value={sesAccessKeyId}
                        onChange={(e) => setSesAccessKeyId(e.target.value)}
                        className="h-8 text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="editSecretKey" className="text-sm">
                        New Secret Access Key
                      </Label>
                      <div className="relative">
                        <Input
                          id="editSecretKey"
                          type={showPassword ? "text" : "password"}
                          value={sesSecretAccessKey}
                          onChange={(e) =>
                            setSesSecretAccessKey(e.target.value)
                          }
                          className="h-8 text-sm pr-8"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                        >
                          {showPassword ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="editConfigSet" className="text-sm">
                        Configuration Set (Optional)
                      </Label>
                      <Input
                        id="editConfigSet"
                        value={sesConfigurationSet}
                        onChange={(e) => setSesConfigurationSet(e.target.value)}
                        className="h-8 text-sm"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2 space-y-1">
                        <Label htmlFor="editSmtpHost" className="text-sm">
                          Host
                        </Label>
                        <Input
                          id="editSmtpHost"
                          value={smtpHost}
                          onChange={(e) => setSmtpHost(e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="editSmtpPort" className="text-sm">
                          Port
                        </Label>
                        <Input
                          id="editSmtpPort"
                          type="number"
                          value={smtpPort}
                          onChange={(e) => setSmtpPort(Number(e.target.value))}
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="editSmtpUsername" className="text-sm">
                        Username
                      </Label>
                      <Input
                        id="editSmtpUsername"
                        value={smtpUsername}
                        onChange={(e) => setSmtpUsername(e.target.value)}
                        className="h-8 text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="editSmtpPassword" className="text-sm">
                        New Password
                      </Label>
                      <div className="relative">
                        <Input
                          id="editSmtpPassword"
                          type={showPassword ? "text" : "password"}
                          value={smtpPassword}
                          onChange={(e) => setSmtpPassword(e.target.value)}
                          className="h-8 text-sm pr-8"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                        >
                          {showPassword ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 pt-1">
                      <label className="flex items-center gap-1.5 text-sm">
                        <input
                          type="checkbox"
                          checked={smtpSecure}
                          onChange={(e) => setSmtpSecure(e.target.checked)}
                        />
                        <span>SSL/TLS</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-sm">
                        <input
                          type="checkbox"
                          checked={smtpIgnoreTls}
                          onChange={(e) => setSmtpIgnoreTls(e.target.checked)}
                        />
                        <span>Ignore TLS Errors</span>
                      </label>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="pt-1">
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="rounded border-input text-primary focus:ring-primary"
              />
              <span>Set as default email provider</span>
            </label>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} className="gap-2">
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isLoading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
