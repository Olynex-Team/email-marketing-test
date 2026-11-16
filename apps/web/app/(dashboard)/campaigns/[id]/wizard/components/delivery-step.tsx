"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  CheckCircle2,
  Send,
  Clock,
  ArrowLeft,
  AlertCircle,
  Loader2,
  XCircle,
} from "lucide-react";

import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@repo/ui/components/card";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { toast } from "@repo/ui/hooks/use-toast";
import { Badge } from "@repo/ui/components/badge";
import { Separator } from "@repo/ui/components/separator";
import { Progress } from "@repo/ui/components/progress";

import type { AudienceSnapshot } from "@repo/validation";
import type { Campaign, CampaignProgress } from "../../../types";
import {
  sendTestEmail,
  sendCampaign,
  scheduleCampaign,
  cancelCampaign,
  getCampaignProgress,
} from "../../../../../../lib/actions/campaigns";

interface DeliveryStepProps {
  campaign: Campaign;
  onPrevStep: () => void;
}

export function DeliveryStep({ campaign, onPrevStep }: DeliveryStepProps) {
  const router = useRouter();

  // Test Email State
  const [testEmail, setTestEmail] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);

  // Delivery State
  const [isSending, setIsSending] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [scheduleTimezone, setScheduleTimezone] = useState<string>(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
      return "UTC";
    }
  });

  // Progress State
  const [progress, setProgress] = useState<CampaignProgress | null>(null);

  const audienceSnapshot = campaign.audienceSnapshot as AudienceSnapshot | null;
  const recipientCount = audienceSnapshot?.recipientCount || 0;
  const hasSubject = !!campaign.campaignContent?.subject;
  const hasHtml = !!campaign.campaignContent?.htmlContent;
  const isReadyForDelivery =
    recipientCount > 0 && hasSubject && hasHtml && campaign.status === "READY";

  const isSendingOrQueued =
    campaign.status === "QUEUED" || campaign.status === "SENDING";

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isSendingOrQueued) {
      // Poll progress every 3 seconds while sending or queued
      const fetchProgress = async () => {
        const result = await getCampaignProgress(campaign.id);
        if (result.success && result.data) {
          setProgress(result.data);
        }
      };

      fetchProgress();
      interval = setInterval(fetchProgress, 3000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [campaign.id, isSendingOrQueued]);

  const handleSendTestEmail = async () => {
    if (!testEmail) {
      toast({
        title: "Error",
        description: "Please enter a test email address.",
        variant: "destructive",
      });
      return;
    }

    setIsSendingTest(true);
    const result = await sendTestEmail(campaign.id, { email: testEmail });
    setIsSendingTest(false);

    if (result.success) {
      toast({
        title: "Success",
        description: "Test email has been queued for sending.",
      });
      setTestEmail("");
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to send test email.",
        variant: "destructive",
      });
    }
  };

  const handleSendNow = async () => {
    if (
      !confirm(
        "Are you sure you want to send this campaign now? This action cannot be undone.",
      )
    ) {
      return;
    }

    setIsSending(true);
    const result = await sendCampaign(campaign.id);
    setIsSending(false);

    if (result.success) {
      toast({
        title: "Success",
        description: "Campaign has been queued for immediate delivery.",
      });
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to send campaign.",
        variant: "destructive",
      });
    }
  };

  const handleSchedule = async () => {
    if (!scheduleDate || !scheduleTime) {
      toast({
        title: "Error",
        description: "Please select both date and time for scheduling.",
        variant: "destructive",
      });
      return;
    }

    let scheduledAt: string;
    try {
      const [year = 1970, month = 1, day = 1] = scheduleDate
        .split("-")
        .map(Number);
      const [hour = 0, minute = 0] = scheduleTime.split(":").map(Number);
      const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);
      const getOffsetMs = (utcMs: number) => {
        const parts = new Intl.DateTimeFormat("en-US", {
          timeZone: scheduleTimezone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hourCycle: "h23",
        }).formatToParts(new Date(utcMs));
        const val = (t: string) =>
          Number(parts.find((p) => p.type === t)?.value || 0);
        const asUtc = Date.UTC(
          val("year"),
          val("month") - 1,
          val("day"),
          val("hour"),
          val("minute"),
          val("second"),
        );
        return asUtc - utcMs;
      };
      const offset1 = getOffsetMs(utcGuess);
      const offset2 = getOffsetMs(utcGuess - offset1);
      scheduledAt = new Date(utcGuess - offset2).toISOString();
    } catch {
      scheduledAt = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
    }

    setIsScheduling(true);
    const result = await scheduleCampaign(campaign.id, {
      scheduledAt,
      timezone: scheduleTimezone,
    });
    setIsScheduling(false);

    if (result.success) {
      toast({
        title: "Success",
        description: "Campaign has been scheduled.",
      });
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to schedule campaign.",
        variant: "destructive",
      });
    }
  };

  const handleCancelSchedule = async () => {
    if (!confirm("Are you sure you want to cancel the scheduled delivery?")) {
      return;
    }

    setIsCancelling(true);
    const result = await cancelCampaign(campaign.id);
    setIsCancelling(false);

    if (result.success) {
      toast({
        title: "Success",
        description: "Campaign schedule has been cancelled.",
      });
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to cancel campaign schedule.",
        variant: "destructive",
      });
    }
  };

  const renderPreflightChecks = () => (
    <Card className="border shadow-xs">
      <CardHeader className="pb-4">
        <CardTitle className="text-md">Pre-flight Checks</CardTitle>
        <CardDescription>
          Verify campaign requirements before delivery.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-3 rounded-lg border bg-card">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-full ${
                recipientCount > 0
                  ? "bg-emerald-500/10 text-emerald-500"
                  : "bg-amber-500/10 text-amber-500"
              }`}
            >
              {recipientCount > 0 ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
            </div>
            <div>
              <p className="text-base font-medium">Audience Selected</p>
              <p className="text-sm text-muted-foreground">
                {recipientCount} recipients calculated
              </p>
            </div>
          </div>
          {recipientCount === 0 && (
            <Badge variant="outline" className="text-amber-500">
              Required
            </Badge>
          )}
        </div>

        <div className="flex items-center justify-between p-3 rounded-lg border bg-card">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-full ${
                hasSubject && hasHtml
                  ? "bg-emerald-500/10 text-emerald-500"
                  : "bg-amber-500/10 text-amber-500"
              }`}
            >
              {hasSubject && hasHtml ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
            </div>
            <div>
              <p className="text-base font-medium">Content Created</p>
              <p className="text-sm text-muted-foreground">
                {hasSubject ? "Subject defined" : "Missing subject"}
                {" • "}
                {hasHtml ? "HTML provided" : "Missing HTML"}
              </p>
            </div>
          </div>
          {(!hasSubject || !hasHtml) && (
            <Badge variant="outline" className="text-amber-500">
              Required
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const renderTestEmail = () => (
    <Card className="border shadow-xs">
      <CardHeader className="pb-4">
        <CardTitle className="text-md">Send Test Email</CardTitle>
        <CardDescription>Send a preview to your inbox.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2">
          <Input
            placeholder="test@example.com"
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            disabled={!hasSubject || !hasHtml || isSendingTest}
          />
          <Button
            variant="secondary"
            onClick={handleSendTestEmail}
            disabled={!hasSubject || !hasHtml || isSendingTest || !testEmail}
          >
            {isSendingTest && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Send Test
          </Button>
        </div>
        {(!hasSubject || !hasHtml) && (
          <p className="text-sm text-muted-foreground mt-2">
            * Content must be defined before testing.
          </p>
        )}
      </CardContent>
    </Card>
  );

  const renderDeliveryOptions = () => {
    if (campaign.status === "SCHEDULED") {
      return (
        <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-500/5 dark:border-amber-500/20 shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-500">
              <Clock className="w-5 h-5" />
              <CardTitle className="text-md">Campaign Scheduled</CardTitle>
            </div>
            <CardDescription>
              This campaign will be sent on{" "}
              {campaign.scheduledAt &&
                format(new Date(campaign.scheduledAt), "PPp")}
              .
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button
              variant="destructive"
              onClick={handleCancelSchedule}
              disabled={isCancelling}
              className="w-full sm:w-auto"
            >
              {isCancelling && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              <XCircle className="w-4 h-4 mr-2" />
              Cancel Schedule
            </Button>
          </CardFooter>
        </Card>
      );
    }

    if (campaign.status === "QUEUED" || campaign.status === "SENDING") {
      return (
        <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-500/5 dark:border-blue-500/20 shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-500">
              <Loader2 className="w-5 h-5 animate-spin" />
              <CardTitle className="text-md">Sending Campaign</CardTitle>
            </div>
            <CardDescription>
              The campaign is currently being dispatched to recipients.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {progress && (
              <div className="space-y-4">
                <div className="flex justify-between text-base">
                  <span>Progress</span>
                  <span className="font-medium">{progress.percentage}%</span>
                </div>
                <Progress value={progress.percentage} className="h-2" />
                <div className="grid grid-cols-2 gap-4 text-base text-muted-foreground mt-4">
                  <div>
                    <span className="block font-medium text-foreground">
                      {progress.sent}
                    </span>
                    Sent
                  </div>
                  <div>
                    <span className="block font-medium text-foreground">
                      {progress.pending}
                    </span>
                    Remaining
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      );
    }

    if (campaign.status === "COMPLETED") {
      return (
        <Card className="border-emerald-200 bg-emerald-50/50 dark:bg-emerald-500/5 dark:border-emerald-500/20 shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-500">
              <CheckCircle2 className="w-5 h-5" />
              <CardTitle className="text-md">Campaign Sent</CardTitle>
            </div>
            <CardDescription>
              This campaign has been successfully dispatched. Check the reports
              for performance metrics.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button
              onClick={() => router.push(`/campaigns/${campaign.id}`)}
              className="w-full sm:w-auto"
            >
              View Report
            </Button>
          </CardFooter>
        </Card>
      );
    }

    if (campaign.status === "CANCELLED" || campaign.status === "FAILED") {
      return (
        <Card className="border-red-200 bg-red-50/50 dark:bg-red-500/5 dark:border-red-500/20 shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2 text-red-600 dark:text-red-500">
              <AlertCircle className="w-5 h-5" />
              <CardTitle className="text-md">
                Campaign {campaign.status}
              </CardTitle>
            </div>
            <CardDescription>
              This campaign delivery was stopped. You can duplicate it to try
              again.
            </CardDescription>
          </CardHeader>
        </Card>
      );
    }

    return (
      <Card className="border shadow-xs">
        <CardHeader className="pb-4 border-b">
          <CardTitle className="text-md">Dispatch Campaign</CardTitle>
          <CardDescription>Choose when to send your campaign.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-8">
          {/* Send Now Option */}
          <div className="space-y-4">
            <div>
              <h4 className="text-base font-semibold flex items-center gap-2">
                <Send className="w-4 h-4 text-primary" />
                Send Immediately
              </h4>
              <p className="text-sm text-muted-foreground mt-1">
                Begin dispatching emails to your audience right now.
              </p>
            </div>
            <Button
              onClick={handleSendNow}
              disabled={!isReadyForDelivery || isSending}
              className="w-full sm:w-auto"
            >
              {isSending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Send Now
            </Button>
          </div>

          <Separator />

          {/* Schedule Option */}
          <div className="space-y-4">
            <div>
              <h4 className="text-base font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                Schedule for Later
              </h4>
              <p className="text-sm text-muted-foreground mt-1">
                Select a date and time to automatically send this campaign.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="space-y-2 flex-1 w-full">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  disabled={!isReadyForDelivery || isScheduling}
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div className="space-y-2 flex-1 w-full">
                <Label htmlFor="time">Time</Label>
                <Input
                  id="time"
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  disabled={!isReadyForDelivery || isScheduling}
                />
              </div>
              <div className="space-y-2 flex-1 w-full">
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={scheduleTimezone}
                  onValueChange={setScheduleTimezone}
                  disabled={!isReadyForDelivery || isScheduling}
                >
                  <SelectTrigger id="timezone" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from(
                      new Set([
                        scheduleTimezone,
                        "UTC",
                        "America/New_York",
                        "America/Chicago",
                        "America/Denver",
                        "America/Los_Angeles",
                        "Europe/London",
                        "Europe/Berlin",
                        "Asia/Dubai",
                        "Asia/Dhaka",
                        "Asia/Singapore",
                        "Asia/Tokyo",
                        "Australia/Sydney",
                      ]),
                    ).map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant="secondary"
                onClick={handleSchedule}
                disabled={
                  !isReadyForDelivery ||
                  isScheduling ||
                  !scheduleDate ||
                  !scheduleTime
                }
                className="w-full sm:w-auto"
              >
                {isScheduling && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Schedule
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-6">
          {renderPreflightChecks()}
          {renderTestEmail()}
        </div>
        <div>{renderDeliveryOptions()}</div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t">
        <Button
          variant="outline"
          size="sm"
          onClick={onPrevStep}
          disabled={isSending || isScheduling || isCancelling}
          className="text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 mr-1" />
          Previous: Review
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/campaigns/${campaign.id}`)}
          className="text-sm"
        >
          Return to Overview
        </Button>
      </div>
    </div>
  );
}
