"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@repo/ui/components/dialog";
import { Badge } from "@repo/ui/components/badge";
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
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case "FAILED":
        return <XCircle className="h-4 w-4 text-rose-500" />;
      case "OPENED":
        return <Eye className="h-4 w-4 text-indigo-500" />;
      case "CLICKED":
        return <MousePointer className="h-4 w-4 text-sky-500" />;
      case "BOUNCED":
      case "HARD_BOUNCE":
      case "SOFT_BOUNCE":
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      case "UNSUBSCRIBED":
        return <UserX className="h-4 w-4 text-slate-500" />;
      case "DISPATCHED":
      default:
        return <Send className="h-4 w-4 text-primary" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Mail className="h-5 w-5 text-primary" />
            Recipient Delivery Journey
          </DialogTitle>
          <DialogDescription>
            Audit log of all dispatch and tracking events recorded for this
            recipient.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-base text-destructive">
            {error}
          </div>
        ) : data ? (
          <div className="space-y-6">
            {/* Recipient Profile Info */}
            <div className="rounded-lg border border-border/60 bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-foreground">
                    {data.recipient.name || "Unnamed Recipient"}
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {data.recipient.email}
                  </p>
                </div>
                <Badge
                  variant={
                    data.recipient.deliveryStatus === "SENT"
                      ? "outline"
                      : data.recipient.deliveryStatus === "FAILED"
                        ? "destructive"
                        : "secondary"
                  }
                  className="capitalize"
                >
                  {data.recipient.deliveryStatus}
                </Badge>
              </div>

              {data.recipient.failureReason && (
                <div className="mt-3 rounded border border-rose-500/20 bg-rose-500/10 p-2 text-sm text-rose-600 dark:text-rose-400">
                  <span className="font-semibold">Failure Reason: </span>
                  {data.recipient.failureReason}
                </div>
              )}
            </div>

            {/* Timeline Stream */}
            <div className="space-y-4">
              <h5 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Event Activity Timeline
              </h5>

              {data.events.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No individual tracking events recorded yet.
                </p>
              ) : (
                <div className="relative border-l-2 border-border/60 pl-4 ml-2 space-y-6">
                  {data.events.map((event: RecipientTimelineEvent) => (
                    <div key={event.id} className="relative">
                      {/* Node Bullet */}
                      <div className="absolute -left-[23px] top-0 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background">
                        {getEventIcon(event.type)}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-foreground">
                            {event.type}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {new Date(event.occurredAt).toLocaleString()}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                          <span>Source: {event.source}</span>
                          {event.providerMessageId && (
                            <span className="font-mono text-[10px] text-muted-foreground/80">
                              • ID: {event.providerMessageId}
                            </span>
                          )}
                        </div>

                        {event.metadata &&
                          Object.keys(event.metadata).length > 0 && (
                            <pre className="mt-1 max-h-24 overflow-x-auto rounded bg-muted/60 p-2 text-[10px] text-muted-foreground">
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
