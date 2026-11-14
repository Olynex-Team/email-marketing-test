"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Globe,
  Plus,
  Copy,
  Check,
  Trash2,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
import { Card } from "@repo/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@repo/ui/components/dialog";
import { useToast } from "@repo/ui/hooks/use-toast";
import { createDomainSchema } from "@repo/validation";
import {
  createDomain,
  deleteDomain,
  verifyDomain,
  getDnsRecords,
  checkDns,
  configureMailFrom,
  type DomainItem,
  type DomainDnsRecord,
  type DomainPurpose,
} from "../../../../lib/actions/domains";

export function DomainsClient({
  initialDomains,
  providers = [],
}: {
  initialDomains: DomainItem[];
  providers?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [domains, setDomains] = useState<DomainItem[]>(initialDomains);

  // Create Domain State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newDomain, setNewDomain] = useState("");
  const [selectedPurposes, setSelectedPurposes] = useState<DomainPurpose[]>([
    "SENDING",
  ]);
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Verification Details State
  const [selectedDomain, setSelectedDomain] = useState<DomainItem | null>(null);
  const [dnsRecords, setDnsRecords] = useState<DomainDnsRecord[]>([]);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isConfiguringMailFrom, setIsConfiguringMailFrom] = useState(false);

  const handleConfigureMailFrom = async () => {
    if (!selectedDomain) return;
    setIsConfiguringMailFrom(true);
    try {
      const res = await configureMailFrom(selectedDomain.id);
      const updated = (res.data?.domain ?? {
        ...selectedDomain,
        mailFromDomain:
          res.data?.mailFromDomain ?? `mail.${selectedDomain.domain}`,
        mailFromStatus: res.data?.mailFromStatus ?? "PENDING",
      }) as DomainItem;
      setDomains((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d)),
      );
      setSelectedDomain(updated);
      const dnsRes = await getDnsRecords(updated.id);
      if (dnsRes.success && dnsRes.data) {
        setDnsRecords(dnsRes.data);
      }
      toast({
        title: "Custom MAIL FROM configured",
        description:
          "Add the generated MX and SPF TXT records at your DNS provider, then re-verify.",
      });
      router.refresh();
    } catch (err: unknown) {
      toast({
        title: "Configuration failed",
        description:
          err instanceof Error
            ? err.message
            : "Unable to configure Custom MAIL FROM.",
        variant: "destructive",
      });
    } finally {
      setIsConfiguringMailFrom(false);
    }
  };
  const [isCheckingDns, setIsCheckingDns] = useState(false);

  // Copy state
  const [copiedHost, setCopiedHost] = useState(false);
  const [copiedValue, setCopiedValue] = useState(false);

  // Delete State
  const [domainToDelete, setDomainToDelete] = useState<DomainItem | null>(null);

  const togglePurpose = (purpose: DomainPurpose) => {
    setSelectedPurposes((prev) =>
      prev.includes(purpose)
        ? prev.filter((p) => p !== purpose)
        : [...prev, purpose],
    );
  };

  const handleCreateDomain = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      const validationResult = createDomainSchema.safeParse({
        domain: newDomain.trim(),
        purposes: selectedPurposes.length > 0 ? selectedPurposes : undefined,
        providerId: selectedProvider || undefined,
      });

      if (!validationResult.success) {
        setErrorMsg(
          validationResult.error.issues[0]?.message || "Invalid input",
        );
        return;
      }

      const res = await createDomain(validationResult.data);

      if (!res.success) {
        throw new Error("Failed to create domain");
      }

      setDomains((prev) => [res.data, ...prev]);
      setIsCreateOpen(false);
      setNewDomain("");
      setSelectedPurposes(["SENDING"]);
      setSelectedProvider("");

      toast({
        title: "Success",
        description: "Domain added successfully.",
      });
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create domain");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openVerification = async (domain: DomainItem) => {
    setSelectedDomain(domain);
    setIsLoadingRecords(true);
    setDnsRecords([]);
    try {
      const res = await getDnsRecords(domain.id);
      if (res.success) {
        setDnsRecords(res.data);
      }
    } catch (e) {
      // ignore
    } finally {
      setIsLoadingRecords(false);
    }
  };

  const handleVerify = async () => {
    if (!selectedDomain) return;
    try {
      setIsVerifying(true);
      const res = await verifyDomain(selectedDomain.id);

      setDomains((prev) =>
        prev.map((d) =>
          d.id === selectedDomain.id
            ? {
                ...d,
                verificationStatus: res.data.status,
                lastCheckedAt: new Date().toISOString(),
              }
            : d,
        ),
      );

      setSelectedDomain((prev) =>
        prev ? { ...prev, verificationStatus: res.data.status } : null,
      );

      if (res.data.status === "VERIFIED") {
        toast({
          title: "Success",
          description: "Ownership verified successfully.",
        });
      } else {
        toast({
          title: "Verification Check Complete",
          description:
            "Ownership not yet verified. DNS changes may take time to propagate.",
        });
      }

      router.refresh();
    } catch (e: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: e.message || "Failed to verify ownership.",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCheckDns = async () => {
    if (!selectedDomain) return;
    try {
      setIsCheckingDns(true);
      const res = await checkDns(selectedDomain.id);

      if (res.success) {
        setDomains((prev) =>
          prev.map((d) =>
            d.id === selectedDomain.id
              ? {
                  ...d,
                  spfStatus: res.data.spf.status,
                  dmarcStatus: res.data.dmarc.status,
                  lastCheckedAt: new Date().toISOString(),
                }
              : d,
          ),
        );
        setSelectedDomain((prev) =>
          prev
            ? {
                ...prev,
                spfStatus: res.data.spf.status,
                dmarcStatus: res.data.dmarc.status,
              }
            : null,
        );

        const recordsRes = await getDnsRecords(selectedDomain.id);
        if (recordsRes.success) {
          setDnsRecords(recordsRes.data);
        }

        toast({ title: "Success", description: "DNS check completed." });
      }

      router.refresh();
    } catch (e: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: e.message || "Failed to check DNS.",
      });
    } finally {
      setIsCheckingDns(false);
    }
  };

  const handleDelete = async () => {
    if (!domainToDelete) return;
    try {
      setIsSubmitting(true);
      await deleteDomain(domainToDelete.id);
      setDomains((prev) => prev.filter((d) => d.id !== domainToDelete.id));
      setDomainToDelete(null);

      toast({ title: "Success", description: "Domain deleted successfully." });
      router.refresh();
    } catch (e: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: e.message || "Failed to delete domain.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyText = (text: string, type: "host" | "value") => {
    navigator.clipboard.writeText(text);
    if (type === "host") {
      setCopiedHost(true);
      setTimeout(() => setCopiedHost(false), 2000);
    } else {
      setCopiedValue(true);
      setTimeout(() => setCopiedValue(false), 2000);
    }
  };

  const renderStatusBadge = (status: string | null) => {
    if (status === "VERIFIED")
      return (
        <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20">
          <CheckCircle2 className="w-3 h-3 mr-1" /> Verified
        </Badge>
      );
    if (status === "FAILED")
      return (
        <Badge variant="destructive">
          <XCircle className="w-3 h-3 mr-1" /> Failed
        </Badge>
      );
    if (status === "VERIFYING")
      return (
        <Badge variant="secondary" className="animate-pulse">
          <Loader2 className="w-3 h-3 mr-1 animate-spin" /> Verifying
        </Badge>
      );
    if (status === "DETECTED")
      return (
        <Badge className="bg-blue-500/10 text-blue-500 hover:bg-blue-500/20">
          <CheckCircle2 className="w-3 h-3 mr-1" /> Detected
        </Badge>
      );
    if (status === "NOT_DETECTED")
      return (
        <Badge variant="secondary">
          <HelpCircle className="w-3 h-3 mr-1" /> Not Detected
        </Badge>
      );
    if (status === "MISSING")
      return (
        <Badge variant="destructive">
          <XCircle className="w-3 h-3 mr-1" /> Missing
        </Badge>
      );
    if (status === "PARTIAL")
      return (
        <Badge className="bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20">
          <AlertTriangle className="w-3 h-3 mr-1" /> Partial
        </Badge>
      );
    if (status === "ERROR")
      return (
        <Badge variant="destructive">
          <AlertTriangle className="w-3 h-3 mr-1" /> Error
        </Badge>
      );
    return (
      <Badge variant="secondary">
        <HelpCircle className="w-3 h-3 mr-1" /> Pending
      </Badge>
    );
  };

  const formatFailureReason = (reason: string | null) => {
    if (reason === "TXT_NOT_FOUND")
      return "DNS TXT record not found yet. DNS changes can take time to propagate.";
    if (reason === "TXT_VALUE_MISMATCH")
      return "DNS TXT record found, but the value does not match exactly.";
    if (reason === "DNS_TIMEOUT")
      return "DNS query timed out. Please try again.";
    if (reason === "DNS_ERROR")
      return "A temporary DNS error occurred. Please try again.";
    return "Verification failed. Please check your DNS records.";
  };

  const getAuthStatus = (domain: DomainItem) => {
    let dkim = null;
    let tracking = null;

    if (Array.isArray(domain.dnsRecords)) {
      const hasDkim = domain.dnsRecords.some((r) => r.purpose === "DKIM");
      if (hasDkim) {
        const dkimVerified = domain.dnsRecords
          .filter((r) => r.purpose === "DKIM")
          .every((r) => r.status === "VERIFIED");
        dkim = dkimVerified ? "VERIFIED" : "MISSING";
      }

      const hasTracking = domain.dnsRecords.some(
        (r) => r.purpose === "TRACKING",
      );
      if (hasTracking) {
        const trackingVerified = domain.dnsRecords
          .filter((r) => r.purpose === "TRACKING")
          .every((r) => r.status === "VERIFIED");
        tracking = trackingVerified ? "VERIFIED" : "MISSING";
      }
    }

    return {
      dkim,
      tracking,
      spf: domain.spfStatus,
      dmarc: domain.dmarcStatus,
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card border border-border rounded-xl p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Globe className="h-6 w-6 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">Domains</h2>
          </div>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Verify ownership of your domains to authorize them for sending
            campaigns and link tracking.
          </p>
        </div>
        <Button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Domain
        </Button>
      </div>

      {domains.length === 0 ? (
        <Card className="p-12 text-center">
          <Globe className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground">
            No domains added
          </h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            Add your first domain to verify ownership and configure it for
            sending.
          </p>
          <Button onClick={() => setIsCreateOpen(true)} className="mt-4">
            <Plus className="h-4 w-4 mr-2" />
            Add Domain
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {domains.map((domain) => {
            const auth = getAuthStatus(domain);
            return (
              <Card
                key={domain.id}
                className="overflow-hidden border border-border/80 hover:border-primary/40 transition-colors"
              >
                <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-base font-semibold text-foreground">
                        {domain.domain}
                      </h3>
                      {renderStatusBadge(domain.verificationStatus)}
                      {domain.status !== "ACTIVE" && (
                        <Badge variant="outline" className="text-xs uppercase">
                          {domain.status}
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 mt-1">
                      {auth.dkim && (
                        <span
                          className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded border ${auth.dkim === "VERIFIED" ? "bg-green-500/10 text-green-600 border-green-200" : "bg-muted text-muted-foreground border-border"}`}
                        >
                          DKIM: {auth.dkim}
                        </span>
                      )}
                      <span
                        className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded border ${auth.spf === "DETECTED" ? "bg-green-500/10 text-green-600 border-green-200" : "bg-muted text-muted-foreground border-border"}`}
                      >
                        SPF: {auth.spf || "NOT SCANNED"}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded border ${auth.dmarc === "DETECTED" ? "bg-green-500/10 text-green-600 border-green-200" : "bg-muted text-muted-foreground border-border"}`}
                      >
                        DMARC: {auth.dmarc || "NOT SCANNED"}
                      </span>
                      {auth.tracking && (
                        <span
                          className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded border ${auth.tracking === "VERIFIED" ? "bg-green-500/10 text-green-600 border-green-200" : "bg-muted text-muted-foreground border-border"}`}
                        >
                          Tracking: {auth.tracking}
                        </span>
                      )}
                      {domain.mailFromDomain && (
                        <span
                          className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded border ${domain.mailFromStatus === "VERIFIED" ? "bg-green-500/10 text-green-600 border-green-200" : "bg-muted text-muted-foreground border-border"}`}
                        >
                          MAIL FROM: {domain.mailFromStatus || "PENDING"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openVerification(domain)}
                      className="flex items-center gap-1.5 text-xs"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verification Details
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDomainToDelete(domain)}
                      className="flex items-center gap-1.5 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Domain Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Domain</DialogTitle>
            <DialogDescription>
              Enter the domain you want to verify ownership of.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateDomain} className="space-y-5 pt-2">
            {errorMsg && (
              <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Domain Name
              </label>
              <Input
                placeholder="e.g. example.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
              />
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">
                Purposes
              </label>
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                    checked={selectedPurposes.includes("SENDING")}
                    onChange={() => togglePurpose("SENDING")}
                  />
                  Sending
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                    checked={selectedPurposes.includes("TRACKING")}
                    onChange={() => togglePurpose("TRACKING")}
                  />
                  Tracking
                </label>
              </div>
              {selectedPurposes.includes("SENDING") &&
                selectedPurposes.includes("TRACKING") && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    Tip: Tracking requires a CNAME on this exact hostname, which
                    DNS providers reject if MX or TXT (Sending) records also
                    live on it. Use a separate subdomain (e.g. track.domain.com)
                    for Tracking.
                  </p>
                )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Email Provider (Optional)
              </label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
              >
                <option value="">No provider selected</option>
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Selecting a provider helps us automatically generate expected
                DKIM and MX configurations for you.
              </p>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Adding..." : "Add Domain"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Verification Details Modal */}
      <Dialog
        open={!!selectedDomain}
        onOpenChange={() => setSelectedDomain(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Domain Verification: {selectedDomain?.domain}
            </DialogTitle>
            <DialogDescription>
              Add the following TXT record to your DNS provider to prove
              ownership.
            </DialogDescription>
          </DialogHeader>

          {isLoadingRecords ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-6 py-2">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium">Status:</span>
                {selectedDomain &&
                  renderStatusBadge(selectedDomain.verificationStatus)}
              </div>

              {selectedDomain?.verificationStatus === "FAILED" &&
                selectedDomain.failureReason && (
                  <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>
                      {formatFailureReason(selectedDomain.failureReason)}
                    </span>
                  </div>
                )}

              {selectedDomain?.verificationStatus === "VERIFIED" && (
                <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg text-sm text-green-600 flex flex-col items-center justify-center gap-2 text-center">
                  <CheckCircle2 className="h-8 w-8 mb-2" />
                  <p className="font-semibold text-base">Ownership Verified</p>
                  <p>
                    This domain has been successfully verified for platform
                    ownership.
                  </p>
                </div>
              )}

              <div className="p-4 border rounded-lg bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-foreground">
                    Custom MAIL FROM (Bounce &amp; SPF Alignment)
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {selectedDomain?.mailFromDomain
                      ? `Bounce domain: ${selectedDomain.mailFromDomain} (${selectedDomain.mailFromStatus || "PENDING"})`
                      : "Enable a dedicated bounce subdomain (e.g. bounce." + (selectedDomain?.domain || "domain.com") + ") for strict DMARC SPF alignment."}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleConfigureMailFrom}
                  disabled={isConfiguringMailFrom || !selectedDomain}
                >
                  {isConfiguringMailFrom && (
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  )}
                  {selectedDomain?.mailFromDomain
                    ? "Re-sync MAIL FROM"
                    : "Configure MAIL FROM"}
                </Button>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                  Required DNS Configuration
                </h3>
                {dnsRecords.map((record, idx) => (
                  <div
                    key={idx}
                    className="p-4 border rounded-lg bg-muted/30 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground font-medium">
                          Type
                        </span>
                        <Badge variant="outline" className="w-fit">
                          {record.type}
                        </Badge>
                        <span className="text-muted-foreground font-medium ml-2">
                          Purpose
                        </span>
                        <span className="text-foreground">
                          {record.purpose}
                        </span>
                      </div>
                      {renderStatusBadge(record.status)}
                    </div>

                    <div className="grid grid-cols-[80px_1fr_auto] gap-2 items-center">
                      <span className="text-sm text-muted-foreground font-medium">
                        Host
                      </span>
                      <Input
                        readOnly
                        value={record.hostname}
                        className="font-mono text-xs bg-card"
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => copyText(record.hostname, "host")}
                      >
                        {copiedHost ? (
                          <Check className="w-4 h-4 text-green-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>

                    {record.value === "MISSING_TRACKING_CNAME_TARGET" ? (
                      <div className="col-span-3 p-3 mt-2 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>
                          Platform configuration error: The tracking CNAME
                          target is not configured on the server. Tracking
                          verification is suspended.
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-[80px_1fr_auto] gap-2 items-center">
                        <span className="text-sm text-muted-foreground font-medium">
                          Value
                        </span>
                        <Input
                          readOnly
                          value={record.value}
                          className="font-mono text-xs bg-card"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => copyText(record.value, "value")}
                        >
                          {copiedValue ? (
                            <Check className="w-4 h-4 text-green-500" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-4 pt-4 border-t border-border">
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                  Detected DNS Configuration
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg bg-card">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">SPF</h4>
                      {renderStatusBadge(
                        selectedDomain?.spfStatus || "NOT_DETECTED",
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Sender Policy Framework configuration detected on your
                      domain.
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg bg-card">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">DMARC</h4>
                      {renderStatusBadge(
                        selectedDomain?.dmarcStatus || "NOT_DETECTED",
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Domain-based Message Authentication policy detected.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedDomain(null)}>
              Close
            </Button>
            {selectedDomain?.verificationStatus !== "VERIFIED" && (
              <Button
                onClick={handleVerify}
                disabled={isVerifying || isLoadingRecords || isCheckingDns}
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />{" "}
                    Verifying...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 mr-2" /> Verify Ownership
                  </>
                )}
              </Button>
            )}
            <Button
              onClick={handleCheckDns}
              disabled={isVerifying || isLoadingRecords || isCheckingDns}
            >
              {isCheckingDns ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Checking
                  DNS...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" /> Check DNS
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog
        open={!!domainToDelete}
        onOpenChange={() => setDomainToDelete(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Domain</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>{domainToDelete?.domain}</strong>?
            </DialogDescription>
          </DialogHeader>

          <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-xs text-destructive flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>This action cannot be undone.</span>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDomainToDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Deleting..." : "Delete Domain"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
