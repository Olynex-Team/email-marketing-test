import { Injectable } from '@nestjs/common';

export interface ProviderMetrics {
  received: number;
  verified: number;
  rejected: number;
  replayed: number;
  processed: number;
  failed: number;
  deadLettered: number;
  lastEventAt?: string;
  lastError?: string;
}

export interface WebhookMetricsSummary {
  uptimeSeconds: number;
  startedAt: string;
  totals: {
    received: number;
    verified: number;
    rejected: number;
    replayed: number;
    processed: number;
    failed: number;
    deadLettered: number;
  };
  providers: Record<string, ProviderMetrics>;
}

@Injectable()
export class WebhookMetricsService {
  private readonly startedAt = new Date();
  private readonly providerMetrics = new Map<string, ProviderMetrics>();

  private getOrCreate(provider: string): ProviderMetrics {
    const key = provider.toUpperCase();
    let m = this.providerMetrics.get(key);
    if (!m) {
      m = {
        received: 0,
        verified: 0,
        rejected: 0,
        replayed: 0,
        processed: 0,
        failed: 0,
        deadLettered: 0,
      };
      this.providerMetrics.set(key, m);
    }
    return m;
  }

  recordReceived(provider: string, count = 1) {
    const m = this.getOrCreate(provider);
    m.received += count;
    m.lastEventAt = new Date().toISOString();
  }

  recordVerified(provider: string, count = 1) {
    const m = this.getOrCreate(provider);
    m.verified += count;
  }

  recordRejected(provider: string, reason?: string, count = 1) {
    const m = this.getOrCreate(provider);
    m.rejected += count;
    if (reason) m.lastError = reason;
  }

  recordReplayed(provider: string, count = 1) {
    const m = this.getOrCreate(provider);
    m.replayed += count;
  }

  recordProcessed(provider: string, count = 1) {
    const m = this.getOrCreate(provider);
    m.processed += count;
  }

  recordFailed(provider: string, error?: string, count = 1) {
    const m = this.getOrCreate(provider);
    m.failed += count;
    if (error) m.lastError = error;
  }

  recordDeadLettered(provider: string, count = 1) {
    const m = this.getOrCreate(provider);
    m.deadLettered += count;
  }

  getMetrics(): WebhookMetricsSummary {
    const totals = {
      received: 0,
      verified: 0,
      rejected: 0,
      replayed: 0,
      processed: 0,
      failed: 0,
      deadLettered: 0,
    };

    const providers: Record<string, ProviderMetrics> = {};

    for (const [name, metrics] of this.providerMetrics.entries()) {
      providers[name] = { ...metrics };
      totals.received += metrics.received;
      totals.verified += metrics.verified;
      totals.rejected += metrics.rejected;
      totals.replayed += metrics.replayed;
      totals.processed += metrics.processed;
      totals.failed += metrics.failed;
      totals.deadLettered += metrics.deadLettered;
    }

    const uptimeSeconds = Math.floor(
      (Date.now() - this.startedAt.getTime()) / 1000,
    );

    return {
      uptimeSeconds,
      startedAt: this.startedAt.toISOString(),
      totals,
      providers,
    };
  }

  reset() {
    this.providerMetrics.clear();
  }
}
