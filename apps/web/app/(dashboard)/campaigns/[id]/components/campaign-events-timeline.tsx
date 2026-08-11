"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Calendar,
  Clock,
  User,
  Cpu,
  RotateCw,
  PlusCircle,
  Users,
  FileCode,
  Send,
  CheckCircle2,
  AlertCircle,
  XCircle,
  PauseCircle,
  PlayCircle,
  RefreshCcw,
  Loader2,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";
import { toast } from "@repo/ui/hooks/use-toast";
import { getCampaignEvents } from "../../../../../lib/actions/campaigns";
import {
  EVENT_TYPE_LABELS,
  EVENT_TYPE_COLORS,
  ACTOR_TYPE_LABELS,
} from "../../utils";
import type { CampaignEventItem, CampaignEventType } from "../../types";

interface CampaignEventsTimelineProps {
  campaignId: string;
  initialEvents?: CampaignEventItem[];
}

const EVENT_ICONS: Record<CampaignEventType, React.ReactNode> = {
  CREATED: <PlusCircle className="h-4 w-4" />,
  AUDIENCE_UPDATED: <Users className="h-4 w-4" />,
  CONTENT_UPDATED: <FileCode className="h-4 w-4" />,
  READY_FOR_DELIVERY: <CheckCircle2 className="h-4 w-4" />,
  SCHEDULED: <Calendar className="h-4 w-4" />,
  STARTED: <Send className="h-4 w-4" />,
  COMPLETED: <CheckCircle2 className="h-4 w-4" />,
  FAILED: <AlertCircle className="h-4 w-4" />,
  CANCELLED: <XCircle className="h-4 w-4" />,
  PAUSED: <PauseCircle className="h-4 w-4" />,
  RESUMED: <PlayCircle className="h-4 w-4" />,
  RETRIED: <RefreshCcw className="h-4 w-4" />,
};

export function CampaignEventsTimeline({
  campaignId,
  initialEvents = [],
}: CampaignEventsTimelineProps) {
  const [events, setEvents] = useState<CampaignEventItem[]>(initialEvents);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getCampaignEvents(campaignId);
      if (res.success && res.data) {
        setEvents(res.data.data);
      } else {
        toast.error(res.error || "Failed to fetch activity timeline.");
      }
    } catch {
      toast.error("An unexpected error occurred loading events.");
    } finally {
      setIsLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    setEvents(initialEvents);
  }, [initialEvents]);

  return (
    <Card className="shadow-xs border bg-card">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <CardTitle className="text-base font-semibold">
            Activity Timeline
          </CardTitle>
          <span className="text-sm text-muted-foreground">
            ({events.length} events)
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchEvents}
          disabled={isLoading}
          className="h-8 text-sm text-muted-foreground hover:text-foreground"
        >
          <RotateCw
            className={`h-3.5 w-3.5 mr-1.5 ${isLoading ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
            Loading timeline...
          </div>
        ) : events.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No events recorded for this campaign yet.
          </div>
        ) : (
          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-border">
            {events.map((event) => {
              const colorClass =
                EVENT_TYPE_COLORS[event.type] ||
                "text-muted-foreground bg-muted border-border";
              const icon = EVENT_ICONS[event.type] || (
                <Clock className="h-4 w-4" />
              );
              const actorLabel =
                ACTOR_TYPE_LABELS[event.actorType] || event.actorType;

              return (
                <div
                  key={event.id}
                  className="relative flex items-start gap-3.5 text-sm"
                >
                  {/* Timeline icon node */}
                  <div
                    className={`absolute -left-6 top-0.5 p-1 rounded-full border ${colorClass} bg-background`}
                  >
                    {icon}
                  </div>

                  {/* Content block */}
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {EVENT_TYPE_LABELS[event.type] || event.type}
                        </span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted border text-muted-foreground">
                          {event.actorType === "USER" ? (
                            <User className="h-2.5 w-2.5" />
                          ) : (
                            <Cpu className="h-2.5 w-2.5" />
                          )}
                          {actorLabel}
                        </span>
                      </div>

                      <span className="text-[11px] text-muted-foreground">
                        {new Date(event.createdAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </span>
                    </div>

                    {/* Metadata rendering if present */}
                    {event.metadata &&
                      Object.keys(event.metadata).length > 0 && (
                        <div className="p-2.5 rounded-md bg-muted/40 border text-[11px] text-muted-foreground font-mono space-y-0.5 mt-1">
                          {Object.entries(event.metadata).map(([k, v]) => (
                            <div key={k} className="flex items-center gap-2">
                              <span className="text-foreground/70 font-semibold">
                                {k}:
                              </span>
                              <span className="text-foreground">
                                {typeof v === "object"
                                  ? JSON.stringify(v)
                                  : String(v)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
