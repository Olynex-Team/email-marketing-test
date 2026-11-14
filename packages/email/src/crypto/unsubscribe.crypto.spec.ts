import {
  generateUnsubscribeToken,
  verifyUnsubscribeToken,
} from './unsubscribe.crypto';

describe('Unsubscribe Crypto', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('Secret Resolution', () => {
    it('should throw if secret is missing in production environment', () => {
      process.env.NODE_ENV = 'production';
      delete process.env.UNSUBSCRIBE_TOKEN_SECRET;

      expect(() => {
        generateUnsubscribeToken('acc', 'contact');
      }).toThrow(/Unsubscribe token secret not found/);
    });

    it('should throw if secret is missing in staging environment', () => {
      process.env.NODE_ENV = 'staging';
      delete process.env.UNSUBSCRIBE_TOKEN_SECRET;

      expect(() => {
        generateUnsubscribeToken('acc', 'contact');
      }).toThrow(/Unsubscribe token secret not found/);
    });

    it('should fallback to DEV_SECRET only in development environment if missing', () => {
      process.env.NODE_ENV = 'development';
      delete process.env.UNSUBSCRIBE_TOKEN_SECRET;

      expect(() => {
        generateUnsubscribeToken('acc', 'contact');
      }).not.toThrow();
    });

    it('should always prefer explicitly provided UNSUBSCRIBE_TOKEN_SECRET', () => {
      process.env.NODE_ENV = 'development';
      process.env.UNSUBSCRIBE_TOKEN_SECRET = 'my_custom_secret';

      const token1 = generateUnsubscribeToken('acc', 'contact');

      delete process.env.UNSUBSCRIBE_TOKEN_SECRET;
      const token2 = generateUnsubscribeToken('acc', 'contact'); // Fallback dev secret

      expect(token1).not.toEqual(token2);
    });
  });

  describe('Token Operations', () => {
    beforeEach(() => {
      process.env.UNSUBSCRIBE_TOKEN_SECRET = 'test_secret_key_123';
    });

    it('should generate and verify a valid token', () => {
      const token = generateUnsubscribeToken('acc_1', 'con_1', 'camp_1');
      const payload = verifyUnsubscribeToken(token);

      expect(payload.accountId).toBe('acc_1');
      expect(payload.contactId).toBe('con_1');
      expect(payload.campaignId).toBe('camp_1');
      expect(payload.purpose).toBe('MARKETING_UNSUBSCRIBE');
      expect(payload.exp).toBeGreaterThan(Date.now());
    });

    it('should reject tampered payload', () => {
      const token = generateUnsubscribeToken('acc_1', 'con_1');
      const parts = token.split('.');

      const payloadObj = JSON.parse(
        Buffer.from(parts[0] as string, 'base64url').toString('utf8'),
      );
      payloadObj.accountId = 'acc_2'; // Cross-account attempt!

      const tamperedB64 = Buffer.from(JSON.stringify(payloadObj)).toString(
        'base64url',
      );
      const tamperedToken = `${tamperedB64}.${parts[1]}`;

      expect(() => {
        verifyUnsubscribeToken(tamperedToken);
      }).toThrow(/Invalid token signature/);
    });

    it('should reject tampered signature', () => {
      const token = generateUnsubscribeToken('acc_1', 'con_1');
      const tamperedToken = token.slice(0, -2) + 'aa';

      expect(() => {
        verifyUnsubscribeToken(tamperedToken);
      }).toThrow(/Invalid token signature/);
    });

    it('should reject expired tokens', () => {
      jest.useFakeTimers();
      const token = generateUnsubscribeToken('acc_1', 'con_1');

      // Advance by 366 days (default expiration is 365 days)
      jest.advanceTimersByTime(366 * 24 * 60 * 60 * 1000);

      expect(() => {
        verifyUnsubscribeToken(token);
      }).toThrow(/Token has expired/);

      jest.useRealTimers();
    });

    it('should reject invalid token formats', () => {
      expect(() => verifyUnsubscribeToken('invalid_token_string')).toThrow(
        /Invalid token format/,
      );
      expect(() => verifyUnsubscribeToken('part1.part2.part3')).toThrow(
        /Invalid token format/,
      );
    });
  });
});
