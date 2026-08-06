import {
  encryptCredentials,
  decryptCredentials,
  maskCredentials,
  EmailProviderFactory,
  AwsSesProvider,
  SmtpProvider,
  StubEmailProvider,
} from '@repo/email';

describe('Email Providers Core & Encryption', () => {
  describe('AES-256-GCM Encryption Utilities', () => {
    it('should encrypt and decrypt AWS SES credentials round-trip', () => {
      const original = {
        region: 'us-east-1',
        accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
        secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
        configurationSet: 'prod-config-set',
      };

      const encrypted = encryptCredentials(original);
      expect(encrypted).not.toContain(
        'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      );
      expect(encrypted.split(':')).toHaveLength(3); // iv:authTag:ciphertext

      const decrypted = decryptCredentials<typeof original>(encrypted);
      expect(decrypted).toEqual(original);
    });

    it('should encrypt and decrypt SMTP credentials round-trip', () => {
      const original = {
        host: 'smtp.mailgun.org',
        port: 587,
        username: 'postmaster@example.com',
        password: 'super-secret-password-123',
        secure: false,
      };

      const encrypted = encryptCredentials(original);
      expect(encrypted).not.toContain('super-secret-password-123');

      const decrypted = decryptCredentials<typeof original>(encrypted);
      expect(decrypted).toEqual(original);
    });

    it('should fail gracefully on corrupted encrypted payload', () => {
      expect(() => decryptCredentials('invalid-payload')).toThrow();
      expect(() => decryptCredentials('part1:part2')).toThrow();
    });

    it('should mask AWS SES credentials properly', () => {
      const raw = {
        region: 'us-west-2',
        accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
        secretAccessKey: 'super-secret-key',
        configurationSet: 'my-config',
      };

      const masked = maskCredentials('AWS_SES', raw);
      expect(masked.accessKeyId).toBe('AKIAIOSFODNN7EXAMPLE');
      expect(masked.secretAccessKey).toBe('••••••••');
      expect(masked.secretAccessKey).not.toContain('super-secret');
    });

    it('should mask SMTP credentials properly', () => {
      const raw = {
        host: 'smtp.sendgrid.net',
        port: 587,
        username: 'apikey',
        password: 'SG.mysecretapikey12345',
        secure: true,
      };

      const masked = maskCredentials('SMTP', raw);
      expect(masked.host).toBe('smtp.sendgrid.net');
      expect(masked.hasPassword).toBe(true);
      expect('password' in masked).toBe(false);
    });
  });

  describe('EmailProviderFactory', () => {
    it('should instantiate AWS SES provider correctly', () => {
      const provider = EmailProviderFactory.create('AWS_SES', {
        region: 'us-east-1',
        accessKeyId: 'AKIAEXAMPLE',
        secretAccessKey: 'secret',
      });
      expect(provider).toBeInstanceOf(AwsSesProvider);
      expect(typeof provider.sendEmail).toBe('function');
      expect(typeof provider.testConnection).toBe('function');
    });

    it('should instantiate SMTP provider correctly', () => {
      const provider = EmailProviderFactory.create('SMTP', {
        host: 'smtp.example.com',
        port: 587,
        username: 'user',
        password: 'pass',
      });
      expect(provider).toBeInstanceOf(SmtpProvider);
      expect(typeof provider.sendEmail).toBe('function');
      expect(typeof provider.testConnection).toBe('function');
    });

    it('should instantiate STUB provider correctly', () => {
      const provider = EmailProviderFactory.create('STUB', {});
      expect(provider).toBeInstanceOf(StubEmailProvider);
    });

    it('should throw for unsupported provider types', () => {
      expect(() => EmailProviderFactory.create('UNKNOWN' as any, {})).toThrow(
        'Unsupported email provider type: UNKNOWN',
      );
    });
  });
});
