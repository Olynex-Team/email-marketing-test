'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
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
  ShieldCheck
} from 'lucide-react';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Badge } from '@repo/ui/components/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@repo/ui/components/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@repo/ui/components/dialog';
import {
  createDomain,
  deleteDomain,
  verifyDomain,
  getDnsRecords,
  type DomainItem,
  type DomainDnsRecord,
  type DomainPurpose,
} from '../../../../../lib/actions/domains';

export function DomainsClient({ initialDomains }: { initialDomains: DomainItem[] }) {
  const router = useRouter();
  const [domains, setDomains] = useState<DomainItem[]>(initialDomains);
  
  // Create Domain State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Verification Details State
  const [selectedDomain, setSelectedDomain] = useState<DomainItem | null>(null);
  const [dnsRecords, setDnsRecords] = useState<DomainDnsRecord[]>([]);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  
  // Copy state
  const [copiedHost, setCopiedHost] = useState(false);
  const [copiedValue, setCopiedValue] = useState(false);

  // Delete State
  const [domainToDelete, setDomainToDelete] = useState<DomainItem | null>(null);

  const handleCreateDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain.trim()) {
      setErrorMsg('Domain is required');
      return;
    }
    
    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      
      const res = await createDomain({
        domain: newDomain.trim(),
        purposes: ['SENDING'],
      });
      
      if (!res.success) {
        throw new Error('Failed to create domain');
      }
      
      setDomains(prev => [res.data, ...prev]);
      setIsCreateOpen(false);
      setNewDomain('');
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create domain');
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
      
      // Update local state
      setDomains(prev => prev.map(d => 
        d.id === selectedDomain.id 
          ? { ...d, verificationStatus: res.data.status, lastCheckedAt: new Date().toISOString() } 
          : d
      ));
      
      // Update selected domain state
      setSelectedDomain(prev => prev ? { ...prev, verificationStatus: res.data.status } : null);
      
      router.refresh();
    } catch (e) {
      // ignore
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDelete = async () => {
    if (!domainToDelete) return;
    try {
      setIsSubmitting(true);
      await deleteDomain(domainToDelete.id);
      setDomains(prev => prev.filter(d => d.id !== domainToDelete.id));
      setDomainToDelete(null);
      router.refresh();
    } catch (e) {
      // ignore
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyText = (text: string, type: 'host' | 'value') => {
    navigator.clipboard.writeText(text);
    if (type === 'host') {
      setCopiedHost(true);
      setTimeout(() => setCopiedHost(false), 2000);
    } else {
      setCopiedValue(true);
      setTimeout(() => setCopiedValue(false), 2000);
    }
  };

  const renderStatusBadge = (status: string) => {
    if (status === 'VERIFIED') return <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20"><CheckCircle2 className="w-3 h-3 mr-1"/> Verified</Badge>;
    if (status === 'FAILED') return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1"/> Failed</Badge>;
    if (status === 'VERIFYING') return <Badge variant="secondary" className="animate-pulse"><Loader2 className="w-3 h-3 mr-1 animate-spin"/> Verifying</Badge>;
    return <Badge variant="secondary"><HelpCircle className="w-3 h-3 mr-1"/> Pending</Badge>;
  };

  const formatFailureReason = (reason: string | null) => {
    if (reason === 'TXT_NOT_FOUND') return 'DNS TXT record not found yet. DNS changes can take time to propagate.';
    if (reason === 'TXT_VALUE_MISMATCH') return 'DNS TXT record found, but the value does not match exactly.';
    if (reason === 'DNS_TIMEOUT') return 'DNS query timed out. Please try again.';
    if (reason === 'DNS_ERROR') return 'A temporary DNS error occurred. Please try again.';
    return 'Verification failed. Please check your DNS records.';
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
            Verify ownership of your domains to authorize them for sending campaigns and link tracking.
          </p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Domain
        </Button>
      </div>

      {domains.length === 0 ? (
        <Card className="p-12 text-center">
          <Globe className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground">No domains added</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            Add your first domain to verify ownership and configure it for sending.
          </p>
          <Button onClick={() => setIsCreateOpen(true)} className="mt-4">
            <Plus className="h-4 w-4 mr-2" />
            Add Domain
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {domains.map((domain) => (
            <Card key={domain.id} className="overflow-hidden border border-border/80 hover:border-primary/40 transition-colors">
              <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-base font-semibold text-foreground">{domain.domain}</h3>
                    {renderStatusBadge(domain.verificationStatus)}
                    {domain.status !== 'ACTIVE' && (
                      <Badge variant="outline" className="text-xs uppercase">{domain.status}</Badge>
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
          ))}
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

          <form onSubmit={handleCreateDomain} className="space-y-4 pt-2">
            {errorMsg && (
              <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Domain Name</label>
              <Input
                placeholder="e.g. example.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Adding...' : 'Add Domain'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Verification Details Modal */}
      <Dialog open={!!selectedDomain} onOpenChange={() => setSelectedDomain(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Domain Verification: {selectedDomain?.domain}</DialogTitle>
            <DialogDescription>
              Add the following TXT record to your DNS provider to prove ownership.
            </DialogDescription>
          </DialogHeader>

          {isLoadingRecords ? (
            <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="space-y-6 py-2">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium">Status:</span>
                {selectedDomain && renderStatusBadge(selectedDomain.verificationStatus)}
              </div>
              
              {selectedDomain?.verificationStatus === 'FAILED' && selectedDomain.failureReason && (
                <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{formatFailureReason(selectedDomain.failureReason)}</span>
                </div>
              )}
              
              {selectedDomain?.verificationStatus === 'VERIFIED' ? (
                <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg text-sm text-green-600 flex flex-col items-center justify-center gap-2 text-center">
                  <CheckCircle2 className="h-8 w-8 mb-2" />
                  <p className="font-semibold text-base">Ownership Verified</p>
                  <p>This domain has been successfully verified for platform ownership.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {dnsRecords.map((record, idx) => (
                    <div key={idx} className="p-4 border rounded-lg bg-muted/30 space-y-3">
                      <div className="grid grid-cols-[80px_1fr] gap-2 items-center text-sm">
                        <span className="text-muted-foreground font-medium">Type</span>
                        <Badge variant="outline" className="w-fit">{record.type}</Badge>
                      </div>
                      
                      <div className="grid grid-cols-[80px_1fr_auto] gap-2 items-center">
                        <span className="text-sm text-muted-foreground font-medium">Host</span>
                        <Input readOnly value={record.hostname} className="font-mono text-xs bg-card" />
                        <Button variant="outline" size="icon" onClick={() => copyText(record.hostname, 'host')}>
                          {copiedHost ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-[80px_1fr_auto] gap-2 items-center">
                        <span className="text-sm text-muted-foreground font-medium">Value</span>
                        <Input readOnly value={record.value} className="font-mono text-xs bg-card" />
                        <Button variant="outline" size="icon" onClick={() => copyText(record.value, 'value')}>
                          {copiedValue ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedDomain(null)}>
              Close
            </Button>
            {selectedDomain?.verificationStatus !== 'VERIFIED' && (
              <Button onClick={handleVerify} disabled={isVerifying || isLoadingRecords}>
                {isVerifying ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/> Verifying...</> : <><RefreshCw className="w-4 h-4 mr-2"/> Verify Domain</>}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Modal */}
      <Dialog open={!!domainToDelete} onOpenChange={() => setDomainToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Domain</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{domainToDelete?.domain}</strong>?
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
            <Button variant="destructive" onClick={handleDelete} disabled={isSubmitting}>
              {isSubmitting ? 'Deleting...' : 'Delete Domain'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
