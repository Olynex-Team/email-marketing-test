import { Controller, Get, Param, Req, Res, Headers } from '@nestjs/common';
import type { Request, Response } from 'express';
import { InboxTrackingService } from './services/inbox-tracking.service';
import { BotDetectorService } from './services/bot-detector.service';

@Controller('track')
export class InboxTrackingController {
  // Transparent 1x1 GIF
  private readonly pixelBuffer = Buffer.from(
    'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    'base64',
  );

  constructor(
    private readonly trackingService: InboxTrackingService,
    private readonly botDetector: BotDetectorService,
  ) {}

  /**
   * Handle Open Tracking Pixel
   * e.g., GET /track/o/:token
   */
  @Get(['o/:token', 'open/:token'])
  async trackOpen(
    @Param('token') token: string,
    @Req() req: Request,
    @Res() res: Response,
    @Headers('user-agent') userAgent: string,
  ) {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
    
    // Serve pixel immediately to prevent email client blocking
    res.setHeader('Content-Type', 'image/gif');
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.status(200).send(this.pixelBuffer);

    // Asynchronously process the event
    if (!this.botDetector.isLikelyBot(userAgent, String(ip))) {
      const metadata = {
        ip,
        userAgent,
        referer: req.headers.referer || '',
        headers: req.headers,
      };
      
      // Do not await this so response is not blocked
      this.trackingService.processOpen(token, metadata).catch(() => {});
    }
  }

  /**
   * Handle Click Tracking Redirect
   * e.g., GET /track/c/:token
   */
  @Get(['c/:token', 'click/:token'])
  async trackClick(
    @Param('token') token: string,
    @Req() req: Request,
    @Res() res: Response,
    @Headers('user-agent') userAgent: string,
  ) {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
    
    const metadata = {
      ip,
      userAgent,
      referer: req.headers.referer || '',
    };

    const targetUrl = await this.trackingService.processClick(token, metadata);

    if (targetUrl) {
      res.redirect(302, targetUrl);
    } else {
      // Fallback redirect if token is invalid or expired
      // In production, this should probably read a fallback URL from env
      res.redirect(302, process.env.API_URL || 'https://example.com');
    }
  }
}
