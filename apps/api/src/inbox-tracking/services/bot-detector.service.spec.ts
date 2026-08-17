import { BotDetectorService } from './bot-detector.service';

describe('BotDetectorService', () => {
  let service: BotDetectorService;

  beforeEach(() => {
    service = new BotDetectorService();
  });

  describe('isLikelyBot', () => {
    it('should allow googleimageproxy as a legitimate open', () => {
      // Test A
      const result = service.isLikelyBot('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.93 Safari/537.36 via googleimageproxy', '1.1.1.1');
      expect(result).toBe(false);
    });

    it('should allow outlook mobile proxies as legitimate opens', () => {
      // Test B
      const resultIos = service.isLikelyBot('Mozilla/5.0 (iPhone; CPU iPhone OS 14_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Outlook-iOS/710', '1.1.1.1');
      expect(resultIos).toBe(false);
      
      const resultAndroid = service.isLikelyBot('Mozilla/5.0 (Linux; Android 11; SM-G991U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.91 Mobile Safari/537.36 Outlook-Android/1.0', '1.1.1.1');
      expect(resultAndroid).toBe(false);
    });

    it('should reject known actual crawlers/scanners', () => {
      // Test C
      expect(service.isLikelyBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', '1.1.1.1')).toBe(true);
      expect(service.isLikelyBot('Datadog Agent/7.27.0', '1.1.1.1')).toBe(true);
      expect(service.isLikelyBot('curl/7.64.1', '1.1.1.1')).toBe(true);
    });
  });
});
