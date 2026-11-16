"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  Users,
  LayoutTemplate,
  CheckCircle2,
  Send,
  ArrowLeft,
  ArrowRight,
  Save,
  Loader2,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Textarea } from "@repo/ui/components/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@repo/ui/components/card";
import { toast } from "@repo/ui/hooks/use-toast";
import { updateCampaign } from "../../../../../../lib/actions/campaigns";
import type { Campaign } from "../../../types";
import type { SenderIdentityT } from "../../../../../../types/sender-identities";
import { AudienceStep } from "./audience-step";
import { ContentStep } from "./content-step";
import { ReviewStep } from "./review-step";
import { DeliveryStep } from "./delivery-step";

interface CampaignWizardProps {
  campaign: Campaign;
  senderIdentities?: SenderIdentityT[];
}

const WIZARD_STEPS = [
  { id: 1, label: "Details", description: "Name & Info", icon: FileText },
  { id: 2, label: "Audience", description: "Recipients", icon: Users },
  {
    id: 3,
    label: "Content",
    description: "Template & Design",
    icon: LayoutTemplate,
  },
  {
    id: 4,
    label: "Review",
    description: "Pre-flight check",
    icon: CheckCircle2,
  },
  { id: 5, label: "Delivery", description: "Schedule & Send", icon: Send },
];

export function CampaignWizard({
  campaign,
  senderIdentities = [],
}: CampaignWizardProps) {
  const [currentCampaign, setCurrentCampaign] = useState<Campaign>(campaign);
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1 Form state
  const [name, setName] = useState(campaign.name);
  const [description, setDescription] = useState(campaign.description || "");
  const [senderIdentityId, setSenderIdentityId] = useState(
    campaign.senderIdentityId || "",
  );
  const [isUpdatingSender, setIsUpdatingSender] = useState(false);

  const handleSenderIdentityChange = async (nextId: string) => {
    setSenderIdentityId(nextId);
    setIsUpdatingSender(true);
    try {
      const res = await updateCampaign(currentCampaign.id, {
        senderIdentityId: nextId || null,
      });
      if (res.success && res.data) {
        setCurrentCampaign(res.data);
        toast.success("Campaign sender identity updated.");
      } else {
        toast.error(res.error || "Failed to update sender identity.");
      }
    } finally {
      setIsUpdatingSender(false);
    }
  };
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const validateStep1 = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) {
      newErrors.name = "Campaign name is required.";
    } else if (name.trim().length > 150) {
      newErrors.name = "Campaign name must be less than 150 characters.";
    }

    if (description.trim().length > 500) {
      newErrors.description = "Description must be less than 500 characters.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveStep1 = async (showToast = true, proceedToNext = false) => {
    if (!validateStep1()) return false;

    setIsSaving(true);
    try {
      const res = await updateCampaign(campaign.id, {
        name: name.trim(),
        description: description.trim() || null,
      });

      if (!res.success) {
        toast.error(res.error || "Failed to save campaign details.");
        return false;
      }

      setCurrentCampaign((prev) => ({
        ...prev,
        name: name.trim(),
        description: description.trim() || null,
      }));

      setHasChanges(false);
      if (showToast) {
        toast.success("Campaign details saved successfully.");
      }

      if (proceedToNext) {
        setCurrentStep(2);
      }
      return true;
    } catch {
      toast.error("An unexpected error occurred.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto pb-16">
      {/* Top Header: Back Link + Title + Save Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/campaigns/${campaign.id}`}
            className="p-2 rounded-lg border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Exit Wizard"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight">
                {name || campaign.name}
              </h1>
              <span className="text-sm px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-mono">
                Step {currentStep} of {WIZARD_STEPS.length}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Campaign Setup Wizard &bull; ID:{" "}
              <span className="font-mono">{campaign.id}</span>
            </p>
          </div>
        </div>

        {/* Global Save Button for Step 1 */}
        {currentStep === 1 && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSaveStep1(true, false)}
              disabled={isSaving || !hasChanges}
              className="text-sm"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              ) : (
                <Save className="h-3.5 w-3.5 mr-1.5" />
              )}
              Save Draft
            </Button>
          </div>
        )}
      </div>

      {/* Stepper Navigation Bar */}
      <div className="grid grid-cols-5 gap-2 border rounded-xl p-2 bg-card/60 shadow-xs">
        {WIZARD_STEPS.map((step) => {
          const Icon = step.icon;
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;

          return (
            <button
              key={step.id}
              type="button"
              onClick={() => {
                if (currentStep === 1 && hasChanges) {
                  handleSaveStep1(false, false);
                }
                setCurrentStep(step.id);
              }}
              className={`flex flex-col sm:flex-row items-center sm:items-start gap-2.5 p-3 rounded-lg text-left transition-all relative ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : isCompleted
                    ? "hover:bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/40"
              }`}
            >
              <div
                className={`p-1.5 rounded-md shrink-0 ${
                  isActive
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : isCompleted
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="hidden sm:flex flex-col min-w-0">
                <span className="text-sm font-semibold truncate leading-tight">
                  {step.label}
                </span>
                <span
                  className={`text-xs truncate ${
                    isActive
                      ? "text-primary-foreground/85"
                      : "text-muted-foreground"
                  }`}
                >
                  {step.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Step Content Area */}
      <div className="flex flex-col gap-6">
        {/* STEP 1: CAMPAIGN DETAILS (FUNCTIONAL) */}
        {currentStep === 1 && (
          <Card className="border shadow-xs">
            <CardHeader>
              <CardTitle className="text-lg">
                Step 1: Campaign Details
              </CardTitle>
              <CardDescription className="text-sm">
                Provide a clear internal name and description to identify this
                campaign in your dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="wiz-name" className="text-sm font-medium">
                  Campaign Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="wiz-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setHasChanges(true);
                    if (errors.name) setErrors((p) => ({ ...p, name: "" }));
                  }}
                  placeholder="e.g. Q3 Customer Newsletter"
                  className={`h-9 text-sm ${errors.name ? "border-destructive" : ""}`}
                  disabled={isSaving}
                />
                {errors.name && (
                  <p className="text-xs font-medium text-destructive">
                    {errors.name}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Internal campaign name used across reports and subscriber
                  activity logs.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wiz-desc" className="text-sm font-medium">
                  Internal Description{" "}
                  <span className="text-muted-foreground font-normal">
                    (optional)
                  </span>
                </Label>
                <Textarea
                  id="wiz-desc"
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setHasChanges(true);
                    if (errors.description)
                      setErrors((p) => ({ ...p, description: "" }));
                  }}
                  placeholder="Notes about the goals, target group, or promo codes for this broadcast..."
                  rows={4}
                  disabled={isSaving}
                  className={`resize-none ${errors.description ? "border-destructive" : ""}`}
                />
                {errors.description && (
                  <p className="text-xs font-medium text-destructive">
                    {errors.description}
                  </p>
                )}
                <p className="text-xs text-muted-foreground tabular-nums">
                  {description.length}/500 characters
                </p>
              </div>

              <div className="space-y-1.5 pt-2 border-t">
                <Label htmlFor="wiz-sender" className="text-sm font-medium">
                  Sender Identity{" "}
                  <span className="text-muted-foreground font-normal">
                    (optional)
                  </span>
                </Label>
                <Select
                  value={senderIdentityId || "__default__"}
                  onValueChange={(value) =>
                    handleSenderIdentityChange(
                      value === "__default__" ? "" : value,
                    )
                  }
                  disabled={isSaving || isUpdatingSender}
                >
                  <SelectTrigger id="wiz-sender" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__default__">
                      Use Default Workspace Sender
                    </SelectItem>
                    {senderIdentities.map((sender) => (
                      <SelectItem key={sender.id} value={sender.id}>
                        {sender.name} &lt;{sender.email}&gt; ({sender.status})
                        {sender.isDefault ? " - Default" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Choose a verified From address for this campaign, or leave on
                  the workspace default sender.
                </p>
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center justify-between pt-4 border-t">
                <Button variant="outline" size="sm" asChild className="text-sm">
                  <Link href={`/campaigns/${campaign.id}`}>
                    <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                    Back to Overview
                  </Link>
                </Button>

                <Button
                  size="sm"
                  onClick={() => handleSaveStep1(true, true)}
                  disabled={isSaving}
                  className="text-sm"
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Save &amp; Continue to Audience
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 2: AUDIENCE */}
        {currentStep === 2 && (
          <AudienceStep
            campaign={currentCampaign}
            onNextStep={() => setCurrentStep(3)}
            onPrevStep={() => setCurrentStep(1)}
          />
        )}

        {/* STEP 3: CONTENT */}
        {currentStep === 3 && (
          <ContentStep
            campaign={currentCampaign}
            onNextStep={() => setCurrentStep(4)}
            onPrevStep={() => setCurrentStep(2)}
          />
        )}

        {/* STEP 4: PRE-FLIGHT REVIEW */}
        {currentStep === 4 && (
          <ReviewStep
            campaign={currentCampaign}
            onCampaignUpdated={setCurrentCampaign}
            onNextStep={() => setCurrentStep(5)}
            onPrevStep={() => setCurrentStep(3)}
            onGoToStep={(step) => setCurrentStep(step)}
          />
        )}

        {/* STEP 5: DELIVERY */}
        {currentStep === 5 && (
          <DeliveryStep
            campaign={currentCampaign}
            onPrevStep={() => setCurrentStep(4)}
          />
        )}
      </div>
    </div>
  );
}
