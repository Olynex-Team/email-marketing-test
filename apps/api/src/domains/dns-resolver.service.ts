import { Injectable } from '@nestjs/common';
import * as dns from 'node:dns/promises';

@Injectable()
export class DnsResolverService {
  /**
   * Resolves TXT records for a given hostname.
   * @param hostname The hostname to resolve (e.g., _platform-verify.example.com)
   * @returns Array of string arrays representing TXT records
   */
  async resolveTxt(hostname: string): Promise<string[][]> {
    try {
      return await dns.resolveTxt(hostname);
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
      return await dns.resolveCname(hostname);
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
  async resolveMx(hostname: string): Promise<{ exchange: string, priority: number }[]> {
    try {
      return await dns.resolveMx(hostname);
    } catch (error: any) {
      if (error.code === 'ENODATA' || error.code === 'ENOTFOUND') {
        return [];
      }
      throw error;
    }
  }
}
