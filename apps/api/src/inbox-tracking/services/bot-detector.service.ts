import { Injectable } from '@nestjs/common';

@Injectable()
export class BotDetectorService {
  /**
   * Evaluates if a request is likely from a bot, pre-fetcher, or image proxy.
   * Based on User-Agent heuristics and known proxy behaviors.
   */
  isLikelyBot(userAgent: string, _ip: string): boolean {
    const ua = (userAgent || '').toLowerCase();

    // 1. Apple Mail Privacy Protection (MPP) / iCloud Private Relay
    // Apple fetches images via proxy with specific User-Agents
    if (
      ua.includes('cfnetwork') ||
      ua.includes('darwin') ||
      ua.includes('macintosh; intel mac os x 10_15_7') // Often used by MPP proxies
    ) {
      // It's harder to uniquely identify MPP just by UA alone, but we often see CFNetwork.
      // A more robust check uses known IP ranges, but UA heuristics are a start.
      // We will rely heavily on Redis deduplication to filter these rapid prefetches.
    }

    // 2. Google Image Proxy (Gmail)
    // We intentionally DO NOT return true here because Gmail routes all images
    // through this proxy. Blocking it would prevent tracking any Gmail opens.
    if (ua.includes('googleimageproxy')) {
      // return false implicitly by continuing
    }

    // 3. Outlook Image Proxy
    // Similar to Google, Outlook routes images through its proxy.
    if (ua.includes('outlook-ios-android') || ua.includes('outlook')) {
      // return false implicitly by continuing
    }

    // 4. General Bots and Crawlers
    const knownBots = [
      'bot',
      'crawler',
      'spider',
      'pingdom',
      'newrelic',
      'datadog',
      'uptime',
      'httpclient',
      'wget',
      'curl',
      'python-urllib',
      'postmanruntime',
    ];

    for (const bot of knownBots) {
      if (ua.includes(bot)) {
        return true;
      }
    }

    return false;
  }
}
