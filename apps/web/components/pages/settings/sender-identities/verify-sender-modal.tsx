'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/components/dialog';
import { Button } from '@repo/ui/components/button';
import { Badge } from '@repo/ui/components/badge';
import { verifySenderIdentity } from '../../../../lib/actions/sender-identities';
import type { SenderIdentityT } from '../../../../types/sender-identities';
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

interface VerifySenderModalProps {
  sender: SenderIdentityT | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function VerifySenderModal({
  sender,
  open,
  onOpenChange,
  onSuccess,
}: VerifySenderModalProps) {
  const [loading, setLoading] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean | null>(null);

  if (!sender) return null;

  const handleVerify = async () => {
    setLoading(true);
    setResultMessage(null);
    setIsSuccess(null);

    const res = await verifySenderIdentity(sender.id);
    setLoading(false);

    if (res.success && res.data) {
      const isVerified = res.data.sender.status === 'VERIFIED';
      setIsSuccess(isVerified);
      setResultMessage(
        res.data.result.message ||
          (isVerified
            ? 'Identity successfully verified and ready for delivery!'
            : 'Verification is still pending in AWS SES. Please confirm via email link.'),
      );
      onSuccess();
    } else {
      setIsSuccess(false);
      setResultMessage(res.error || 'Verification check failed.');
    }
  };

  const isAws = sender.provider?.type === 'AWS_SES';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">
                Identity Verification
              </DialogTitle>
              <DialogDescription>
                Check or trigger verification for this sender address.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="p-3 border rounded-lg bg-muted/40 flex items-center justify-between">
            <div>
              <div className="text-base font-semibold">{sender.name}</div>
              <div className="text-sm text-muted-foreground">
                {sender.email}
              </div>
            </div>
            <div>
              {sender.status === 'VERIFIED' ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Verified
                </Badge>
              ) : sender.status === 'PENDING' ? (
                <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 gap-1">
                  <Clock className="h-3 w-3" /> Pending Verification
                </Badge>
              ) : (
                <Badge variant="destructive" className="gap-1">
                  <AlertCircle className="h-3 w-3" /> {sender.status}
                </Badge>
              )}
            </div>
          </div>

          {isAws ? (
            <div className="text-sm space-y-2 text-muted-foreground bg-blue-500/5 p-3 rounded-md border border-blue-500/10">
              <p className="font-medium text-foreground">
                AWS SES Verification Process:
              </p>
              <ol className="list-decimal list-inside space-y-1">
                <li>
                  AWS sends a verification email to{' '}
                  <strong>{sender.email}</strong>.
                </li>
                <li>
                  Open the email and click the confirmation link provided by
                  Amazon.
                </li>
                <li>
                  Click <strong>Check Verification Status</strong> below to
                  refresh state.
                </li>
              </ol>
            </div>
          ) : (
            <div className="text-sm space-y-1 text-muted-foreground bg-muted/40 p-3 rounded-md border">
              <p className="font-medium text-foreground">
                SMTP Transport Verification:
              </p>
              <p>
                Verification performs a live handshake with your configured SMTP
                server ({sender.provider?.name}) to ensure headers and
                credentials accept outgoing mail for this address.
              </p>
            </div>
          )}

          {resultMessage && (
            <div
              className={`p-3 rounded-lg border text-base flex items-start gap-2 ${
                isSuccess
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-destructive/30 bg-destructive/10 text-destructive'
              }`}
            >
              {isSuccess ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <div>{resultMessage}</div>
            </div>
          )}
        </div>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Close
          </Button>
          <Button onClick={handleVerify} disabled={loading} className="gap-1.5">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Checking...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" /> Check Status
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
