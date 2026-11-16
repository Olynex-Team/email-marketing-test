"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@repo/ui/components/dialog";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Eye,
  MousePointer,
  Mail,
  Send,
  AlertTriangle,
  UserX,
} from "lucide-react";
import { getRecipientTimeline } from "../../../../lib/actions/reports";
import { StatusBadge } from "../../../../components/ui/StatusBadge";
import type {
  RecipientTimelineResponse,
  RecipientTimelineEvent,
} from "@repo/validation";

interface RecipientTimelineModalProps {
  campaignId: string;
  recipientId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RecipientTimelineModal({
  campaignId,
  recipientId,
  open,
  onOpenChange,
}: RecipientTimelineModalProps) {
  const [data, setData] = useState<RecipientTimelineResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && recipientId && campaignId) {
      setLoading(true);
      setError(null);
      getRecipientTimeline(campaignId, recipientId)
        .then((res) => {
          if (res.success && res.data) {
            setData(res.data);
          } else {
            setError(res.error || "Failed to load timeline");
          }
        })
        .catch((err) => {
          setError(err.message || "Error loading timeline");
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setData(null);
    }
  }, [open, recipientId, campaignId]);

  const getEventIcon = (type: string) => {
    switch (type) {
      case "DELIVERED":
        return <CheckCircle2 className="h-3.5 w-3.5 text-success" />;
      case "FAILED":
        return <XCircle className="h-3.5 w-3.5 text-destructive" />;
      case "OPENED":
        return <Eye className="h-3.5 w-3.5 text-primary" />;
      case "CLICKED":
        return <MousePointer className="h-3.5 w-3.5 text-info" />;
      case "BOUNCED":
      case "HARD_BOUNCE":
      case "SOFT_BOUNCE":
        return <AlertTriangle className="h-3.5 w-3.5 text-warning" />;
      case "UNSUBSCRIBED":
        return <UserX className="h-3.5 w-3.5 text-muted-foreground" />;
      case "DISPATCHED":
      default:
        return <Send className="h-3.5 w-3.5 text-primary" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Mail className="h-4 w-4 text-primary" />
            Recipient Delivery Journey
          </DialogTitle>
          <DialogDescription>
            Audit log of dispatch and tracking events recorded for this
            recipient.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="rounded-lg border border-destructive/20 bg-destructive-subtle p-4 text-sm text-destructive-text">
            {error}
          </div>
        ) : data ? (
          <div className="space-y-6">
            <div className="rounded-lg border border-border bg-muted/35 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-base font-semibold text-foreground">
                    {data.recipient.name || "Unnamed Recipient"}
                  </h4>
                  <p className="font-mono text-sm text-muted-foreground">
                    {data.recipient.email}
                  </p>
                </div>
                <StatusBadge
                  status={
                    data.recipient.deliveryStatus === "SENT"
                      ? "DELIVERED"
                      : data.recipient.deliveryStatus
                  }
                />
              </div>

              {data.recipient.failureReason && (
                <div className="mt-3 rounded-md border border-destructive/20 bg-destructive-subtle p-3 text-sm text-destructive-text">
                  <span className="font-semibold">Failure Reason: </span>
                  {data.recipient.failureReason}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Event Activity Timeline
              </h5>

              {data.events.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No individual tracking events recorded yet.
                </p>
              ) : (
                <div className="relative ml-2 space-y-5 border-l-2 border-border pl-5">
                  {data.events.map((event: RecipientTimelineEvent) => (
                    <div key={event.id} className="relative">
                      <div className="absolute -left-[29px] top-0 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card">
                        {getEventIcon(event.type)}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-semibold text-foreground">
                            {event.type}
                          </span>
                          <span className="text-sm text-muted-foreground tabular-nums">
                            {new Date(event.occurredAt).toLocaleString()}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                          <span>Source: {event.source}</span>
                          {event.providerMessageId && (
                            <span className="font-mono text-sm text-muted-foreground">
                              • ID: {event.providerMessageId}
                            </span>
                          )}
                        </div>

                        {event.metadata &&
                          Object.keys(event.metadata).length > 0 && (
                            <pre className="mt-1.5 max-h-24 overflow-x-auto rounded-md border border-border bg-muted/60 p-2.5 font-mono text-sm text-muted-foreground">
                              {JSON.stringify(event.metadata, null, 2)}
                            </pre>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
