'use client';

import React, { useState } from 'react';
import Link from 'next/link';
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
  Sparkles,
  Info,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@repo/ui/components/card';
import { toast } from '@repo/ui/hooks/use-toast';
import { updateCampaign } from '../../../../../../lib/actions/campaigns';
import type { Campaign } from '../../../types';

interface CampaignWizardProps {
  campaign: Campaign;
}

const WIZARD_STEPS = [
  { id: 1, label: 'Details', description: 'Name & Info', icon: FileText },
  { id: 2, label: 'Audience', description: 'Recipients', icon: Users },
  { id: 3, label: 'Content', description: 'Template & Design', icon: LayoutTemplate },
  { id: 4, label: 'Review', description: 'Pre-flight check', icon: CheckCircle2 },
  { id: 5, label: 'Delivery', description: 'Schedule & Send', icon: Send },
];

export function CampaignWizard({ campaign }: CampaignWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1 Form state
  const [name, setName] = useState(campaign.name);
  const [description, setDescription] = useState(campaign.description || '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const validateStep1 = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) {
      newErrors.name = 'Campaign name is required.';
    } else if (name.trim().length > 150) {
      newErrors.name = 'Campaign name must be less than 150 characters.';
    }

    if (description.trim().length > 500) {
      newErrors.description = 'Description must be less than 500 characters.';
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
        toast.error(res.error || 'Failed to save campaign details.');
        return false;
      }

      setHasChanges(false);
      if (showToast) {
        toast.success('Campaign details saved successfully.');
      }

      if (proceedToNext) {
        setCurrentStep(2);
      }
      return true;
    } catch {
      toast.error('An unexpected error occurred.');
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
              <h1 className="text-xl font-bold tracking-tight">{name || campaign.name}</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-mono">
                Step {currentStep} of {WIZARD_STEPS.length}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Campaign Setup Wizard &bull; ID: <span className="font-mono">{campaign.id}</span>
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
              className="text-xs"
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
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : isCompleted
                    ? 'hover:bg-muted text-foreground'
                    : 'text-muted-foreground hover:bg-muted/40'
              }`}
            >
              <div
                className={`p-1.5 rounded-md shrink-0 ${
                  isActive
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : isCompleted
                      ? 'bg-primary/10 text-primary'
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="hidden sm:flex flex-col min-w-0">
                <span className="text-xs font-semibold truncate leading-tight">
                  {step.label}
                </span>
                <span
                  className={`text-[10px] truncate ${
                    isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'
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
              <CardTitle className="text-lg">Step 1: Campaign Details</CardTitle>
              <CardDescription className="text-xs">
                Provide a clear internal name and description to identify this campaign in your dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="wiz-name" className="text-xs font-medium">
                  Campaign Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="wiz-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setHasChanges(true);
                    if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="e.g. Q3 Customer Newsletter"
                  className={`h-9 text-sm ${errors.name ? 'border-destructive' : ''}`}
                  disabled={isSaving}
                />
                {errors.name && (
                  <p className="text-[11px] font-medium text-destructive">{errors.name}</p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Internal campaign name used across reports and subscriber activity logs.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wiz-desc" className="text-xs font-medium">
                  Internal Description <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
                <textarea
                  id="wiz-desc"
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setHasChanges(true);
                    if (errors.description) setErrors((p) => ({ ...p, description: '' }));
                  }}
                  placeholder="Notes about the goals, target group, or promo codes for this broadcast..."
                  rows={4}
                  disabled={isSaving}
                  className={`w-full resize-none rounded-md border bg-background px-3 py-2 text-xs shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                    errors.description ? 'border-destructive' : 'border-input'
                  }`}
                />
                {errors.description && (
                  <p className="text-[11px] font-medium text-destructive">{errors.description}</p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  {description.length}/500 characters
                </p>
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center justify-between pt-4 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="text-xs"
                >
                  <Link href={`/campaigns/${campaign.id}`}>
                    <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                    Back to Overview
                  </Link>
                </Button>

                <Button
                  size="sm"
                  onClick={() => handleSaveStep1(true, true)}
                  disabled={isSaving}
                  className="text-xs"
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

        {/* STEP 2: AUDIENCE (PLACEHOLDER FOR PHASE B) */}
        {currentStep === 2 && (
          <Card className="border shadow-xs">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="text-lg">Step 2: Audience Selection</CardTitle>
                  <CardDescription className="text-xs">
                    Choose who receives this email campaign.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 pt-2">
              <div className="rounded-xl border border-dashed p-8 text-center bg-muted/20">
                <div className="p-3 rounded-full bg-primary/10 text-primary inline-flex mb-3">
                  <Users className="h-7 w-7" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  Audience Targeting (Phase B)
                </h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1.5 mb-4">
                  In the upcoming phase, you will be able to target your contacts using static Lists, flexible Tags, or dynamic Segments with real-time recipient estimation.
                </p>
                <div className="inline-flex items-center gap-2 text-xs bg-card border px-3 py-1.5 rounded-full text-muted-foreground">
                  <Info className="h-3.5 w-3.5 text-primary" />
                  <span>Default: All active subscribed contacts</span>
                </div>
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center justify-between pt-4 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentStep(1)}
                  className="text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                  Previous: Details
                </Button>

                <Button
                  size="sm"
                  onClick={() => setCurrentStep(3)}
                  className="text-xs"
                >
                  Next: Content
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 3: CONTENT (PLACEHOLDER FOR PHASE B) */}
        {currentStep === 3 && (
          <Card className="border shadow-xs">
            <CardHeader>
              <div className="flex items-center gap-2">
                <LayoutTemplate className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="text-lg">Step 3: Email Content &amp; Template</CardTitle>
                  <CardDescription className="text-xs">
                    Design or select the email template to send.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 pt-2">
              <div className="rounded-xl border border-dashed p-8 text-center bg-muted/20">
                <div className="p-3 rounded-full bg-primary/10 text-primary inline-flex mb-3">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  Template Snapshot &amp; Visual Builder (Phase B)
                </h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1.5 mb-4">
                  In Phase B, you will choose from your saved Templates library or start fresh in the Visual Email Builder. A persistent template snapshot will ensure future template changes do not affect this campaign.
                </p>
                <Button variant="outline" size="sm" asChild className="text-xs">
                  <Link href="/templates" target="_blank">
                    Manage Templates
                    <ExternalLink className="h-3 w-3 ml-1" />
                  </Link>
                </Button>
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center justify-between pt-4 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentStep(2)}
                  className="text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                  Previous: Audience
                </Button>

                <Button
                  size="sm"
                  onClick={() => setCurrentStep(4)}
                  className="text-xs"
                >
                  Next: Review
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 4: REVIEW (PLACEHOLDER FOR PHASE B) */}
        {currentStep === 4 && (
          <Card className="border shadow-xs">
            <CardHeader>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="text-lg">Step 4: Pre-flight Review</CardTitle>
                  <CardDescription className="text-xs">
                    Inspect your campaign parameters and send a test email.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 pt-2">
              <div className="rounded-xl border border-dashed p-8 text-center bg-muted/20">
                <div className="p-3 rounded-full bg-primary/10 text-primary inline-flex mb-3">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  Campaign Pre-Flight &amp; Test Sending (Phase B)
                </h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1.5 mb-4">
                  Review audience counts, subject lines, spam score checks, and dispatch real test emails to your inbox before publishing.
                </p>
                <div className="text-xs text-muted-foreground">
                  Current Campaign Name: <span className="font-semibold text-foreground">{name}</span>
                </div>
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center justify-between pt-4 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentStep(3)}
                  className="text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                  Previous: Content
                </Button>

                <Button
                  size="sm"
                  onClick={() => setCurrentStep(5)}
                  className="text-xs"
                >
                  Next: Delivery
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 5: DELIVERY (PLACEHOLDER FOR PHASE B) */}
        {currentStep === 5 && (
          <Card className="border shadow-xs">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Send className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="text-lg">Step 5: Schedule &amp; Delivery</CardTitle>
                  <CardDescription className="text-xs">
                    Dispatch immediately or schedule for future delivery.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 pt-2">
              <div className="rounded-xl border border-dashed p-8 text-center bg-muted/20">
                <div className="p-3 rounded-full bg-primary/10 text-primary inline-flex mb-3">
                  <Clock className="h-7 w-7" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  Dispatch &amp; Queue Scheduler (Phase B)
                </h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1.5 mb-4">
                  Dispatch directly via BullMQ background workers with chunked delivery, automatic retries, and live sending progress tracking.
                </p>
                <Button variant="outline" size="sm" asChild className="text-xs">
                  <Link href={`/campaigns/${campaign.id}`}>
                    Finish &amp; Return to Campaign Overview
                  </Link>
                </Button>
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center justify-between pt-4 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentStep(4)}
                  className="text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                  Previous: Review
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="text-xs"
                >
                  <Link href={`/campaigns/${campaign.id}`}>
                    Back to Campaign Overview
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
