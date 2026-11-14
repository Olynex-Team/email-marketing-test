"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Send,
  Mail,
  Users,
  LayoutTemplate,
  Clock,
  RefreshCw,
  Loader2,
  Eye,
  Sparkles,
  Layers,
  Tag as TagIcon,
  List as ListIcon,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Badge } from "@repo/ui/components/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@repo/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@repo/ui/components/dialog";
import { Separator } from "@repo/ui/components/separator";
import { Skeleton } from "@repo/ui/components/skeleton";
import { toast } from "@repo/ui/hooks/use-toast";
import {
  getCampaign,
  getCampaignReadiness,
  prepareCampaignForDelivery,
  sendTestEmail,
  getCampaignAudience,
  getCampaignContent,
} from "../../../../../../lib/actions/campaigns";
import type {
  Campaign,
  CampaignReadinessResponse,
  CampaignReadinessError,
  CampaignAudienceData,
  CampaignContentData,
} from "../../../types";

interface ReviewStepProps {
  campaign: Campaign;
  onCampaignUpdated: (campaign: Campaign) => void;
  onNextStep: () => void;
  onPrevStep: () => void;
  onGoToStep: (step: number) => void;
}

export function ReviewStep({
  campaign,
  onCampaignUpdated,
  onNextStep,
  onPrevStep,
  onGoToStep,
}: ReviewStepProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  // Data states
  const [readiness, setReadiness] = useState<CampaignReadinessResponse | null>(
    null,
  );
  const [audienceData, setAudienceData] = useState<CampaignAudienceData | null>(
    null,
  );
  const [contentData, setContentData] = useState<CampaignContentData | null>(
    null,
  );
  const [activeCampaign, setActiveCampaign] = useState<Campaign>(campaign);

  // Test email state
  const [testEmail, setTestEmail] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);

  // Email preview modal state
  const [previewOpen, setPreviewOpen] = useState(false);

  const loadAllData = useCallback(
    async (showRefreshIndicator = false) => {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const [readinessRes, campaignRes, audienceRes, contentRes] =
          await Promise.all([
            getCampaignReadiness(campaign.id),
            getCampaign(campaign.id),
            getCampaignAudience(campaign.id),
            getCampaignContent(campaign.id),
          ]);

        if (readinessRes.success && readinessRes.data) {
          setReadiness(readinessRes.data);
        }

        if (campaignRes.success && campaignRes.data) {
          setActiveCampaign(campaignRes.data);
          onCampaignUpdated(campaignRes.data);
        }

        if (audienceRes.success && audienceRes.data) {
          setAudienceData(audienceRes.data);
        }

        if (contentRes.success && contentRes.data) {
          setContentData(contentRes.data);
        }
      } catch {
        toast({
          title: "Error",
          description: "Failed to load pre-flight review data.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [campaign.id, onCampaignUpdated],
  );

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Handle Send Test Email
  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!testEmail.trim()) {
      toast({
        title: "Error",
        description: "Please enter a destination email address.",
        variant: "destructive",
      });
      return;
    }

    setIsSendingTest(true);
    try {
      const res = await sendTestEmail(campaign.id, { email: testEmail.trim() });
      if (res.success) {
        toast({
          title: "Test Email Sent",
          description: `A preview email was dispatched to ${testEmail.trim()}.`,
        });
        setTestEmail("");
      } else {
        toast({
          title: "Failed to send test email",
          description:
            res.error || "Please verify the recipient email address.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "An unexpected error occurred while sending test email.",
        variant: "destructive",
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  // Handle Proceed to Delivery (Validates and transitions DRAFT -> READY)
  const handleProceedToDelivery = async () => {
    setIsValidating(true);
    try {
      const res = await prepareCampaignForDelivery(campaign.id);

      if (res.success && res.data) {
        if (res.data.ready) {
          if (res.data.campaign) {
            setActiveCampaign(res.data.campaign);
            onCampaignUpdated(res.data.campaign);
          } else {
            const fresh = await getCampaign(campaign.id);
            if (fresh.success && fresh.data) {
              setActiveCampaign(fresh.data);
              onCampaignUpdated(fresh.data);
            }
          }

          toast({
            title: "Campaign Ready",
            description:
              "Campaign pre-flight validation passed. You can now schedule or send.",
          });

          onNextStep();
        } else {
          // Validation failed
          setReadiness({
            ready: false,
            status: res.data.status,
            errors: res.data.errors,
            checks: res.data.checks,
          });

          const errorMessages = res.data.errors
            .map((err: CampaignReadinessError) => err.message)
            .join(" ");

          toast({
            title: "Validation Incomplete",
            description:
              errorMessages ||
              "Please resolve all highlighted requirements before proceeding to delivery.",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Validation Error",
          description: res.error || "Failed to prepare campaign for delivery.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "An unexpected error occurred during campaign validation.",
        variant: "destructive",
      });
    } finally {
      setIsValidating(false);
    }
  };

  // Helper calculations
  const audienceSnapshot = activeCampaign.audienceSnapshot;
  const recipientCount = audienceSnapshot?.recipientCount ?? 0;
  const campaignContent =
    contentData?.content || activeCampaign.campaignContent;

  const selectedListNames: string[] =
    audienceData?.options?.lists
      ?.filter((l) => audienceData.audience?.listIds?.includes(l.id))
      ?.map((l) => l.name) || [];

  const selectedTagNames: string[] =
    audienceData?.options?.tags
      ?.filter((t) => audienceData.audience?.tagIds?.includes(t.id))
      ?.map((t) => t.name) || [];

  const selectedSegmentNames: string[] =
    audienceData?.options?.segments
      ?.filter((s) => audienceData.audience?.segmentIds?.includes(s.id))
      ?.map((s) => s.name) || [];

  const templateName =
    contentData?.templates?.find((t) => t.id === campaignContent?.templateId)
      ?.name ||
    (campaignContent?.templateId ? "Custom Template" : "Standard Draft");

  const isOverallReady = readiness?.ready ?? false;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. OVERALL READINESS BANNER */}
      <Card
        className={`border-2 transition-all ${
          isOverallReady
            ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10"
            : "border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10"
        }`}
      >
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                className={`p-3 rounded-xl shrink-0 ${
                  isOverallReady
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                }`}
              >
                {isOverallReady ? (
                  <CheckCircle2 className="h-7 w-7" />
                ) : (
                  <AlertTriangle className="h-7 w-7" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold tracking-tight">
                    {isOverallReady
                      ? "Campaign Ready for Delivery"
                      : "Campaign Pre-Flight Incomplete"}
                  </h2>
                  <Badge
                    variant={isOverallReady ? "default" : "outline"}
                    className={
                      isOverallReady
                        ? "bg-emerald-600 hover:bg-emerald-600 text-white"
                        : "border-amber-500/40 text-amber-700 dark:text-amber-400"
                    }
                  >
                    {isOverallReady ? "PASSED" : "ACTION REQUIRED"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1 max-w-2xl leading-relaxed">
                  {isOverallReady
                    ? "All parameters, audience snapshots, and email content have been verified. Proceed to Delivery to send or schedule your campaign."
                    : "Review the checklist below to address missing information before dispatching this campaign to your audience."}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => loadAllData(true)}
              disabled={isRefreshing}
              className="shrink-0 text-sm gap-1.5"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              Re-run Checks
            </Button>
          </div>

          {/* Validation Errors List if any */}
          {readiness?.errors && readiness.errors.length > 0 && (
            <div className="mt-4 pt-4 border-t border-amber-500/20 space-y-2">
              <span className="text-sm font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Blocking Issues to Resolve:
              </span>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                {readiness.errors.map((err, idx) => (
                  <li
                    key={idx}
                    className="flex flex-col gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md p-3"
                  >
                    <div className="flex items-center gap-2">
                      <XCircle className="h-4 w-4 shrink-0" />
                      <span className="font-medium">{err.message}</span>
                    </div>
                    {err.action && err.href && (
                      <Button asChild variant="outline" size="sm" className="w-fit mt-1 h-7 text-xs">
                        <Link href={err.href}>
                          {err.action} <ArrowRight className="h-3 w-3 ml-1" />
                        </Link>
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. READINESS CHECKLIST */}
      <Card className="border shadow-xs">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Pre-flight Verification Checklist
          </CardTitle>
          <CardDescription className="text-sm">
            Automated health checks ensuring high inbox deliverability and
            message accuracy.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 divide-y text-sm">
          {/* Check 1: Campaign Details */}
          <div className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
            <div className="flex items-center gap-3">
              {readiness?.checks.detailsComplete ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive shrink-0" />
              )}
              <div>
                <span className="font-medium text-foreground">
                  Campaign Details Configured
                </span>
                <p className="text-muted-foreground text-[11px]">
                  Internal campaign name and tracking metadata defined.
                </p>
              </div>
            </div>
            {!readiness?.checks.detailsComplete && (
              <Button
                variant="ghost"
                size="sm"
                className="text-sm h-7 text-primary"
                onClick={() => onGoToStep(1)}
              >
                Edit Details
              </Button>
            )}
          </div>

          {/* Check 2: Audience Selected */}
          <div className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
            <div className="flex items-center gap-3">
              {readiness?.checks.audienceSelected ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive shrink-0" />
              )}
              <div>
                <span className="font-medium text-foreground">
                  Audience Source Selected
                </span>
                <p className="text-muted-foreground text-[11px]">
                  Lists, tags, or dynamic segments designated for delivery.
                </p>
              </div>
            </div>
            {!readiness?.checks.audienceSelected && (
              <Button
                variant="ghost"
                size="sm"
                className="text-sm h-7 text-primary"
                onClick={() => onGoToStep(2)}
              >
                Select Audience
              </Button>
            )}
          </div>

          {/* Check 3: Audience Snapshot */}
          <div className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
            <div className="flex items-center gap-3">
              {readiness?.checks.audienceSnapshotCreated ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive shrink-0" />
              )}
              <div>
                <span className="font-medium text-foreground">
                  Audience Snapshot Resolved
                </span>
                <p className="text-muted-foreground text-[11px]">
                  {recipientCount > 0
                    ? `Recipient count locked at ${recipientCount.toLocaleString()} subscriber${recipientCount === 1 ? "" : "s"}.`
                    : "Target audience currently resolves to 0 recipients."}
                </p>
              </div>
            </div>
            {!readiness?.checks.audienceSnapshotCreated && (
              <Button
                variant="ghost"
                size="sm"
                className="text-sm h-7 text-primary"
                onClick={() => onGoToStep(2)}
              >
                Refresh Audience
              </Button>
            )}
          </div>

          {/* Check 4: Email Subject Line */}
          <div className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
            <div className="flex items-center gap-3">
              {readiness?.checks.subjectPresent ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive shrink-0" />
              )}
              <div>
                <span className="font-medium text-foreground">
                  Subject Line Defined
                </span>
                <p className="text-muted-foreground text-[11px]">
                  {campaignContent?.subject
                    ? `"${campaignContent.subject}"`
                    : "Subject line is empty."}
                </p>
              </div>
            </div>
            {!readiness?.checks.subjectPresent && (
              <Button
                variant="ghost"
                size="sm"
                className="text-sm h-7 text-primary"
                onClick={() => onGoToStep(3)}
              >
                Add Subject
              </Button>
            )}
          </div>

          {/* Check 5: HTML Content Generated */}
          <div className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
            <div className="flex items-center gap-3">
              {readiness?.checks.htmlGenerated ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive shrink-0" />
              )}
              <div>
                <span className="font-medium text-foreground">
                  HTML Body Content Rendered
                </span>
                <p className="text-muted-foreground text-[11px]">
                  Responsive email body markup verified for multi-client
                  rendering.
                </p>
              </div>
            </div>
            {!readiness?.checks.htmlGenerated && (
              <Button
                variant="ghost"
                size="sm"
                className="text-sm h-7 text-primary"
                onClick={() => onGoToStep(3)}
              >
                Edit Content
              </Button>
            )}
          </div>

          {/* Check 6: Template Snapshot */}
          <div className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
            <div className="flex items-center gap-3">
              {readiness?.checks.templateSnapshotAttached ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive shrink-0" />
              )}
              <div>
                <span className="font-medium text-foreground">
                  Template Version Snapshot Immutable
                </span>
                <p className="text-muted-foreground text-[11px]">
                  Design snapshot secured; future template edits will not mutate
                  this campaign.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. SUMMARY GRIDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Campaign & Audience Summary */}
        <Card className="border shadow-xs">
          <CardHeader className="pb-3 border-b">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Audience &amp; Target Criteria
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onGoToStep(2)}
                className="text-sm h-7"
              >
                Edit
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-4 text-sm">
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border">
              <span className="text-muted-foreground font-medium">
                Total Targeted Recipients
              </span>
              <span className="text-base font-bold text-foreground">
                {recipientCount.toLocaleString()}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-start justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <ListIcon className="h-3.5 w-3.5" />
                  Target Lists ({selectedListNames.length}):
                </span>
                <div className="flex flex-wrap gap-1 justify-end max-w-[65%]">
                  {selectedListNames.length > 0 ? (
                    selectedListNames.map((name: string, i: number) => (
                      <Badge
                        key={i}
                        variant="secondary"
                        className="text-[10px] py-0"
                      >
                        {name}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-muted-foreground italic text-[11px]">
                      None
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-start justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <TagIcon className="h-3.5 w-3.5" />
                  Target Tags ({selectedTagNames.length}):
                </span>
                <div className="flex flex-wrap gap-1 justify-end max-w-[65%]">
                  {selectedTagNames.length > 0 ? (
                    selectedTagNames.map((name: string, i: number) => (
                      <Badge
                        key={i}
                        variant="outline"
                        className="text-[10px] py-0"
                      >
                        {name}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-muted-foreground italic text-[11px]">
                      None
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-start justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5" />
                  Target Segments ({selectedSegmentNames.length}):
                </span>
                <div className="flex flex-wrap gap-1 justify-end max-w-[65%]">
                  {selectedSegmentNames.length > 0 ? (
                    selectedSegmentNames.map((name: string, i: number) => (
                      <Badge
                        key={i}
                        variant="outline"
                        className="text-[10px] py-0"
                      >
                        {name}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-muted-foreground italic text-[11px]">
                      None
                    </span>
                  )}
                </div>
              </div>

              <Separator className="my-2" />

              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Audience Snapshot Time:
                </span>
                <span className="font-mono">
                  {audienceSnapshot?.resolvedAt
                    ? format(
                        new Date(audienceSnapshot.resolvedAt),
                        "MMM d, yyyy HH:mm:ss",
                      )
                    : "Pending Resolution"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Email Content Summary */}
        <Card className="border shadow-xs">
          <CardHeader className="pb-3 border-b">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <LayoutTemplate className="h-4 w-4 text-primary" />
                Email Content &amp; Design
              </CardTitle>
              <div className="flex items-center gap-1">
                {campaignContent?.htmlContent && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewOpen(true)}
                    className="text-sm h-7 gap-1"
                  >
                    <Eye className="h-3 w-3" />
                    Preview
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onGoToStep(3)}
                  className="text-sm h-7"
                >
                  Edit
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-3 text-sm">
            <div>
              <span className="text-muted-foreground text-[11px] block">
                Subject Line
              </span>
              <p className="font-semibold text-foreground mt-0.5">
                {campaignContent?.subject || (
                  <span className="text-destructive italic">
                    Missing Subject
                  </span>
                )}
              </p>
            </div>

            <div>
              <span className="text-muted-foreground text-[11px] block">
                Preview Text (Preheader)
              </span>
              <p className="text-muted-foreground text-sm mt-0.5">
                {campaignContent?.previewText || (
                  <span className="italic">No preview text specified</span>
                )}
              </p>
            </div>

            <Separator className="my-2" />

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="text-muted-foreground block">Template:</span>
                <span className="font-medium text-foreground truncate block">
                  {templateName}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">
                  Editor Mode:
                </span>
                <Badge
                  variant="outline"
                  className="text-[10px] uppercase mt-0.5"
                >
                  {campaignContent?.editorMode || "BUILDER"}
                </Badge>
              </div>
              <div>
                <span className="text-muted-foreground block">
                  Template Version:
                </span>
                <span className="font-mono text-foreground">
                  v{campaignContent?.templateVersion || 1}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">
                  HTML Payload:
                </span>
                <span className="font-mono text-foreground">
                  {campaignContent?.htmlContent
                    ? `${(campaignContent.htmlContent.length / 1024).toFixed(1)} KB`
                    : "0 KB"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 4. SEND TEST EMAIL SECTION */}
      <Card className="border shadow-xs bg-muted/10">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            Send Test Preview
          </CardTitle>
          <CardDescription className="text-sm">
            Send a live demonstration email to your inbox to inspect rendering
            across desktop and mobile clients.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4">
          <form
            onSubmit={handleSendTestEmail}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="flex-1">
              <Label htmlFor="review-test-email" className="sr-only">
                Test Email Address
              </Label>
              <Input
                id="review-test-email"
                type="email"
                placeholder="name@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                disabled={isSendingTest}
                className="h-9 text-sm"
              />
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={isSendingTest || !testEmail.trim()}
              className="text-sm h-9 gap-1.5 shrink-0"
            >
              {isSendingTest ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Send Test Email
            </Button>
          </form>
          <p className="text-[11px] text-muted-foreground mt-2">
            Test sends do not alter campaign delivery state or decrement
            audience recipient lists.
          </p>
        </CardContent>
      </Card>

      {/* 5. NAVIGATION CONTROLS */}
      <div className="flex items-center justify-between pt-4 border-t">
        <Button
          variant="outline"
          size="sm"
          onClick={onPrevStep}
          disabled={isValidating}
          className="text-sm gap-1.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Previous: Content
        </Button>

        <Button
          size="sm"
          onClick={handleProceedToDelivery}
          disabled={isValidating}
          className="text-sm gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          {isValidating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Validating Readiness...
            </>
          ) : (
            <>
              Next: Delivery
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </Button>
      </div>

      {/* EMAIL PREVIEW MODAL */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-4 border-b">
            <div className="flex items-center justify-between pr-6">
              <div>
                <DialogTitle className="text-base font-semibold">
                  {campaignContent?.subject || "Email Preview"}
                </DialogTitle>
                <DialogDescription className="text-sm mt-0.5">
                  Preheader: {campaignContent?.previewText || "None"}
                </DialogDescription>
              </div>
              <Badge variant="outline" className="text-sm">
                {campaignContent?.editorMode || "BUILDER"}
              </Badge>
            </div>
          </DialogHeader>
          <div className="flex-1 overflow-auto bg-slate-100 dark:bg-slate-900 p-6 flex justify-center items-start">
            <div className="w-full max-w-2xl bg-white rounded-lg shadow-md overflow-hidden border">
              <iframe
                srcDoc={
                  campaignContent?.htmlContent ||
                  '<p style="padding:24px;font-family:Arial,sans-serif;color:#666;">No content rendered</p>'
                }
                title="Campaign Email Review Preview"
                className="w-full border-0 bg-white"
                style={{ minHeight: "520px" }}
                sandbox="allow-same-origin"
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
