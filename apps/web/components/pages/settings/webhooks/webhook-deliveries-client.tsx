"use client";

import { useState } from "react";
import { ArrowLeft, Play, AlertCircle, FileJson, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Badge } from "@repo/ui/components/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { format } from "date-fns";
import Link from "next/link";
import { WebhookEndpoint, WebhookDelivery, getWebhookDeliveryDetail } from "../../../../lib/actions/webhooks";
import { EmptyState } from "../../../ui/EmptyState";
import { WebhookTestDialog } from "./webhook-test-dialog";

export function WebhookDeliveriesClient({
  webhook,
  initialDeliveries,
}: {
  webhook: WebhookEndpoint;
  initialDeliveries: { items: WebhookDelivery[]; total: number; page: number; totalPages: number };
}) {
  const [isTestOpen, setIsTestOpen] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState<WebhookDelivery | null>(null);
  const [deliveryDetails, setDeliveryDetails] = useState<WebhookDelivery | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const handleRowClick = async (delivery: WebhookDelivery) => {
    setSelectedDelivery(delivery);
    setIsLoadingDetail(true);
    try {
      const detail = await getWebhookDeliveryDetail(webhook.id, delivery.id);
      setDeliveryDetails(detail as any);
    } catch (error) {
      console.error("Failed to fetch detail:", error);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/settings/webhooks">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="font-heading text-xl font-semibold tracking-tight flex items-center gap-2">
            {webhook.name}
            <Badge variant={webhook.enabled ? "success" : "neutral"}>
              {webhook.enabled ? "Active" : "Disabled"}
            </Badge>
          </h2>
          <p className="text-muted-foreground text-sm font-mono mt-1">
            {webhook.url}
          </p>
        </div>
        <div className="ml-auto">
          <Button onClick={() => setIsTestOpen(true)} className="gap-2">
            <Play className="h-4 w-4" />
            Send Test Event
          </Button>
        </div>
      </div>

      <div className="bg-card p-6 rounded-lg border shadow-sm">
        <h3 className="text-lg font-medium mb-4">Signature Verification</h3>
        <p className="text-sm text-muted-foreground mb-4">
          All webhook requests contain a <code className="bg-muted px-1 rounded">Webhook-Signature</code> header.
          Use your endpoint's secret to verify the payload's authenticity.
        </p>
        <div className="bg-muted p-4 rounded-md overflow-x-auto text-sm font-mono">
          <pre>{`// 1. Extract signature header
const signatureHeader = req.headers['webhook-signature']; // "t=1712345678,v1=abc..."

// 2. Parse timestamp and signature
const [tPart, v1Part] = signatureHeader.split(',');
const timestamp = tPart.split('=')[1];
const signature = v1Part.split('=')[1];

// 3. Construct canonical string
const canonicalString = \`\${timestamp}.\${JSON.stringify(req.body)}\`;

// 4. Compute HMAC-SHA256
const crypto = require('crypto');
const computedSignature = crypto
  .createHmac('sha256', process.env.WEBHOOK_SECRET)
  .update(canonicalString, 'utf8')
  .digest('hex');

// 5. Verify
if (computedSignature !== signature) throw new Error("Invalid signature");
`}</pre>
        </div>
      </div>

      <div className="bg-card rounded-lg border shadow-sm">
        <div className="p-4 border-b">
          <h3 className="font-semibold">Delivery History</h3>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Event</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Attempt</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead className="text-right">Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {initialDeliveries.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-48 text-center">
                  <EmptyState
                    icon={FileJson as any}
                    title="No deliveries yet"
                    description="When events occur, delivery attempts will appear here."
                  />
                </TableCell>
              </TableRow>
            ) : (
              initialDeliveries.items.map((delivery) => (
                <TableRow 
                  key={delivery.id} 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleRowClick(delivery)}
                >
                  <TableCell>
                    <div className="font-medium">{delivery.eventType}</div>
                    <div className="text-sm text-muted-foreground">{delivery.eventId}</div>
                  </TableCell>
                  <TableCell>
                    {delivery.responseError ? (
                      <Badge variant="destructive" className="gap-1">
                        <XCircle className="h-3 w-3" />
                        Failed
                      </Badge>
                    ) : delivery.responseStatus && delivery.responseStatus >= 200 && delivery.responseStatus < 300 ? (
                      <Badge variant="default" className="bg-green-600 hover:bg-green-700 gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Success ({delivery.responseStatus})
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1 text-orange-600 border-orange-600">
                        <AlertCircle className="h-3 w-3" />
                        Error ({delivery.responseStatus || "Network"})
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{delivery.attempt}</TableCell>
                  <TableCell>{delivery.durationMs ? `${delivery.durationMs}ms` : "-"}</TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground whitespace-nowrap">
                    {format(new Date(delivery.createdAt), "MMM d, HH:mm:ss")}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!selectedDelivery} onOpenChange={(open) => !open && setSelectedDelivery(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Delivery Details</DialogTitle>
          </DialogHeader>
          {isLoadingDetail ? (
            <div className="py-8 text-center text-muted-foreground">Loading payload details...</div>
          ) : deliveryDetails ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-semibold text-muted-foreground">Event Type</div>
                  <div>{deliveryDetails.eventType}</div>
                </div>
                <div>
                  <div className="font-semibold text-muted-foreground">Event ID</div>
                  <div className="font-mono text-sm">{deliveryDetails.eventId}</div>
                </div>
                <div>
                  <div className="font-semibold text-muted-foreground">Response Status</div>
                  <div>{deliveryDetails.responseStatus || "N/A"}</div>
                </div>
                <div>
                  <div className="font-semibold text-muted-foreground">Error</div>
                  <div className="text-destructive">{deliveryDetails.responseError || "None"}</div>
                </div>
              </div>

              <div>
                <div className="font-semibold text-sm text-muted-foreground mb-2">Request Payload</div>
                <div className="bg-muted p-4 rounded-md overflow-x-auto text-sm font-mono">
                  <pre>{JSON.stringify(deliveryDetails.requestPayload, null, 2)}</pre>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <WebhookTestDialog 
        webhookId={webhook.id}
        open={isTestOpen}
        onOpenChange={setIsTestOpen}
      />
    </div>
  );
}
