"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { Badge } from "@repo/ui/components/badge";
import {
  Cloud,
  Server,
  Key,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
} from "lucide-react";
import { createEmailProvider } from "../../../../lib/actions/email-providers";
import type { EmailProviderType } from "../../../../types/email-providers";

interface CreateProviderDialogProps {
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

export function CreateProviderDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateProviderDialogProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [type, setType] = useState<EmailProviderType>("AWS_SES");
  const [name, setName] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // AWS SES state
  const [sesRegion, setSesRegion] = useState("us-east-1");
  const [sesAccessKeyId, setSesAccessKeyId] = useState("");
  const [sesSecretAccessKey, setSesSecretAccessKey] = useState("");
  const [sesConfigurationSet, setSesConfigurationSet] = useState("");

  // SMTP state
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpUsername, setSmtpUsername] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpIgnoreTls, setSmtpIgnoreTls] = useState(false);

  const resetForm = () => {
    setStep(1);
    setType("AWS_SES");
    setName("");
    setIsDefault(false);
    setShowPassword(false);
    setError(null);
    setSesRegion("us-east-1");
    setSesAccessKeyId("");
    setSesSecretAccessKey("");
    setSesConfigurationSet("");
    setSmtpHost("");
    setSmtpPort(587);
    setSmtpUsername("");
    setSmtpPassword("");
    setSmtpSecure(false);
    setSmtpIgnoreTls(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleNext = () => {
    if (!name.trim()) {
      setName(type === "AWS_SES" ? "AWS SES Production" : "Custom SMTP Server");
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    let credentials: Record<string, unknown> = {};

    if (type === "AWS_SES") {
      if (!sesRegion || !sesAccessKeyId.trim() || !sesSecretAccessKey.trim()) {
        setError("Please fill in all required AWS SES credential fields.");
        setIsLoading(false);
        return;
      }
      credentials = {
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
        setError("Please fill in all required SMTP server fields.");
        setIsLoading(false);
        return;
      }
      credentials = {
        host: smtpHost.trim(),
        port: Number(smtpPort),
        username: smtpUsername.trim(),
        password: smtpPassword,
        secure: smtpSecure,
        ignoreTls: smtpIgnoreTls,
      };
    }

    const res = await createEmailProvider({
      name: name.trim() || (type === "AWS_SES" ? "AWS SES" : "SMTP Server"),
      type,
      credentials,
      isDefault,
    });

    setIsLoading(false);

    if (res.success) {
      handleOpenChange(false);
      if (onSuccess) onSuccess();
    } else {
      setError(res.error || "Failed to create email provider");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold">
              {step === 1
                ? "Select Email Provider"
                : `Configure ${type === "AWS_SES" ? "AWS SES" : "SMTP"}`}
            </DialogTitle>
            <Badge variant="outline" className="text-sm">
              Step {step} of 2
            </Badge>
          </div>
          <DialogDescription>
            {step === 1
              ? "Choose your transport provider for dispatching campaign and transactional emails."
              : "Enter your credentials securely. All keys are encrypted at rest using AES-256-GCM."}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-base text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}

        {step === 1 ? (
          <div className="grid grid-cols-2 gap-4 py-4">
            {/* AWS SES Option */}
            <button
              type="button"
              onClick={() => setType("AWS_SES")}
              className={`group flex flex-col items-start gap-3 rounded-xl border p-4 text-left transition-all hover:border-primary/50 hover:shadow-sm ${
                type === "AWS_SES"
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border bg-card"
              }`}
            >
              <div
                className={`rounded-lg p-2.5 ${
                  type === "AWS_SES"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground group-hover:text-foreground"
                }`}
              >
                <Cloud className="h-6 w-6" />
              </div>
              <div>
                <div className="font-semibold text-base flex items-center gap-1.5">
                  AWS SES
                  {type === "AWS_SES" && (
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Amazon Simple Email Service. High-deliverability cloud
                  infrastructure.
                </p>
              </div>
            </button>

            {/* SMTP Option */}
            <button
              type="button"
              onClick={() => setType("SMTP")}
              className={`group flex flex-col items-start gap-3 rounded-xl border p-4 text-left transition-all hover:border-primary/50 hover:shadow-sm ${
                type === "SMTP"
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border bg-card"
              }`}
            >
              <div
                className={`rounded-lg p-2.5 ${
                  type === "SMTP"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground group-hover:text-foreground"
                }`}
              >
                <Server className="h-6 w-6" />
              </div>
              <div>
                <div className="font-semibold text-base flex items-center gap-1.5">
                  Custom SMTP
                  {type === "SMTP" && (
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Connect any standard SMTP server (SendGrid, Mailgun, Postmark,
                  Self-hosted).
                </p>
              </div>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="providerName" className="text-sm font-semibold">
                Provider Name *
              </Label>
              <Input
                id="providerName"
                placeholder={
                  type === "AWS_SES" ? "AWS SES Primary" : "Corporate SMTP"
                }
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {type === "AWS_SES" ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="sesRegion" className="text-sm font-semibold">
                    AWS Region *
                  </Label>
                  <Select value={sesRegion} onValueChange={setSesRegion}>
                    <SelectTrigger id="sesRegion">
                      <SelectValue placeholder="Select AWS region" />
                    </SelectTrigger>
                    <SelectContent>
                      {AWS_REGIONS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="accessKeyId"
                    className="text-sm font-semibold"
                  >
                    Access Key ID *
                  </Label>
                  <Input
                    id="accessKeyId"
                    placeholder="AKIAIOSFODNN7EXAMPLE"
                    value={sesAccessKeyId}
                    onChange={(e) => setSesAccessKeyId(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="secretAccessKey"
                    className="text-sm font-semibold"
                  >
                    Secret Access Key *
                  </Label>
                  <div className="relative">
                    <Input
                      id="secretAccessKey"
                      type={showPassword ? "text" : "password"}
                      placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                      value={sesSecretAccessKey}
                      onChange={(e) => setSesSecretAccessKey(e.target.value)}
                      required
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="configurationSet"
                    className="text-sm font-semibold"
                  >
                    Configuration Set (Optional)
                  </Label>
                  <Input
                    id="configurationSet"
                    placeholder="my-configuration-set"
                    value={sesConfigurationSet}
                    onChange={(e) => setSesConfigurationSet(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2 space-y-1.5">
                    <Label htmlFor="smtpHost" className="text-sm font-semibold">
                      Host *
                    </Label>
                    <Input
                      id="smtpHost"
                      placeholder="smtp.mailgun.org"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="smtpPort" className="text-sm font-semibold">
                      Port *
                    </Label>
                    <Input
                      id="smtpPort"
                      type="number"
                      placeholder="587"
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(Number(e.target.value))}
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  {[
                    { port: 587, secure: false, label: "587 (STARTTLS)" },
                    { port: 465, secure: true, label: "465 (SSL/TLS)" },
                    { port: 25, secure: false, label: "25 (Plain)" },
                  ].map((preset) => (
                    <button
                      key={preset.port}
                      type="button"
                      onClick={() => {
                        setSmtpPort(preset.port);
                        setSmtpSecure(preset.secure);
                      }}
                      className={`text-sm px-2.5 py-1 rounded-md border transition-colors ${
                        smtpPort === preset.port
                          ? "border-primary bg-primary/10 text-primary font-medium"
                          : "border-border bg-muted/50 text-muted-foreground"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="smtpUsername"
                    className="text-sm font-semibold"
                  >
                    Username *
                  </Label>
                  <Input
                    id="smtpUsername"
                    placeholder="apikey or user@example.com"
                    value={smtpUsername}
                    onChange={(e) => setSmtpUsername(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="smtpPassword"
                    className="text-sm font-semibold"
                  >
                    Password *
                  </Label>
                  <div className="relative">
                    <Input
                      id="smtpPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••••••••••"
                      value={smtpPassword}
                      onChange={(e) => setSmtpPassword(e.target.value)}
                      required
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="create-smtp-secure"
                      checked={smtpSecure}
                      onCheckedChange={(checked) => setSmtpSecure(checked === true)}
                    />
                    <Label
                      htmlFor="create-smtp-secure"
                      className="text-sm font-normal cursor-pointer"
                    >
                      SSL/TLS (Secure Connection)
                    </Label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="create-smtp-ignore-tls"
                      checked={smtpIgnoreTls}
                      onCheckedChange={(checked) =>
                        setSmtpIgnoreTls(checked === true)
                      }
                    />
                    <Label
                      htmlFor="create-smtp-ignore-tls"
                      className="text-sm font-normal cursor-pointer"
                    >
                      Ignore TLS Certificate Errors
                    </Label>
                  </div>
                </div>
              </>
            )}

            <div className="pt-3 border-t border-border flex items-center gap-2">
              <Checkbox
                id="create-provider-default"
                checked={isDefault}
                onCheckedChange={(checked) => setIsDefault(checked === true)}
              />
              <Label
                htmlFor="create-provider-default"
                className="text-sm font-medium cursor-pointer"
              >
                Set as default email provider for this account
              </Label>
            </div>

            <DialogFooter className="pt-3 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
                disabled={isLoading}
                className="gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button type="submit" disabled={isLoading} className="gap-2">
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {isLoading ? "Saving..." : "Save Provider"}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step === 1 && (
          <DialogFooter>
            <Button variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleNext} className="gap-1.5">
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
