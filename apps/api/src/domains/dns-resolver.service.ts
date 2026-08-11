import { Injectable } from '@nestjs/common';
import * as dns from 'node:dns/promises';

@Injectable()
export class DnsResolverService {
  private readonly resolver: dns.Resolver;

  constructor() {
    this.resolver = new dns.Resolver();
    // Use public DNS servers instead of the system default, which may be
    // unreliable (e.g. 127.0.0.1 from Docker/VPN returning ECONNREFUSED).
    this.resolver.setServers(['1.1.1.1', '8.8.8.8']);
  }

  /**
   * Resolves TXT records for a given hostname.
   * @param hostname The hostname to resolve (e.g., _platform-verify.example.com)
   * @returns Array of string arrays representing TXT records
   */
  async resolveTxt(hostname: string): Promise<string[][]> {
    try {
      return await this.resolver.resolveTxt(hostname);
    } catch (error: any) {
      if (error.code === 'ENODATA' || error.code === 'ENOTFOUND') {
        return [];
      }
      throw error;
    }
  }

  /**
   * Resolves CNAME records for a given hostname.
   * @param hostname The hostname to resolve
   * @returns Array of CNAME targets
   */
  async resolveCname(hostname: string): Promise<string[]> {
    try {
      return await this.resolver.resolveCname(hostname);
    } catch (error: any) {
      if (error.code === 'ENODATA' || error.code === 'ENOTFOUND') {
        return [];
      }
      throw error;
    }
  }

  /**
   * Resolves MX records for a given hostname.
   * @param hostname The hostname to resolve
   * @returns Array of MX records
   */
  async resolveMx(
    hostname: string,
  ): Promise<{ exchange: string; priority: number }[]> {
    try {
      return await this.resolver.resolveMx(hostname);
    } catch (error: any) {
      if (error.code === 'ENODATA' || error.code === 'ENOTFOUND') {
        return [];
      }
      throw error;
    }
  }
}
