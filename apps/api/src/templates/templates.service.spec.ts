import { Test, TestingModule } from '@nestjs/testing';
import { TemplatesService } from './templates.service';
import { prisma } from '@repo/database';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  analyzeEmailQuality,
  generateEmailHtml,
  getTemplatePresetById,
  getTemplatePresets,
} from '@repo/validation';
import {
  EmailProviderFactory,
  TemplateEngineService,
  encryptCredentials,
} from '@repo/email';

jest.mock('@repo/database', () => ({
  Prisma: {
    DbNull: 'DbNull',
  },
  prisma: {
    template: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    senderIdentity: {
      findFirst: jest.fn(),
    },
    accountSettings: {
      findUnique: jest.fn(),
    },
  },
}));

describe('TemplatesService', () => {
  let service: TemplatesService;
  const accountId = 'acc-123';

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [TemplatesService],
    }).compile();

    service = module.get<TemplatesService>(TemplatesService);
  });

  describe('getPresets', () => {
    it('returns curated enterprise presets with compiled HTML', () => {
      const presets = service.getPresets();
      expect(presets.length).toBeGreaterThanOrEqual(8);
      for (const preset of presets) {
        expect(preset.htmlContent).toContain('<!DOCTYPE html');
        expect(preset.textContent.length).toBeGreaterThan(10);
        expect(preset.builderContent.sections.length).toBeGreaterThan(2);
      }
    });

    it('filters presets by category and search keyword', () => {
      const promo = service.getPresets({ category: 'promotional' });
      expect(promo.length).toBeGreaterThanOrEqual(1);
      expect(promo.every((p) => p.category === 'promotional')).toBe(true);

      const blackFriday = service.getPresets({ search: 'Black Friday' });
      expect(blackFriday.some((p) => p.id === 'black-friday-vip')).toBe(true);
    });
  });

  describe('createFromPreset', () => {
    it('throws NotFoundException when presetId does not exist', async () => {
      await expect(
        service.createFromPreset(accountId, {
          presetId: 'unknown-preset',
          status: 'DRAFT',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('creates a unique BUILDER template automatically when name collides', async () => {
      const preset = getTemplatePresetById('black-friday-vip')!;
      (prisma.template.findFirst as jest.Mock)
        .mockResolvedValueOnce({ id: 'tpl-1' }) // first name exists
        .mockResolvedValueOnce(null); // "(2)" available

      (prisma.template.create as jest.Mock).mockImplementation(
        async ({ data }) => ({
          id: 'tpl-new',
          ...data,
        }),
      );

      const created = await service.createFromPreset(accountId, {
        presetId: 'black-friday-vip',
        status: 'DRAFT',
      });

      expect(created.name).toBe(`${preset.name} (2)`);
      expect(created.type).toBe('BUILDER');
      expect(created.content).toContain('BF10VIP');
    });

    it('throws ConflictException when explicit name already exists', async () => {
      (prisma.template.findFirst as jest.Mock).mockResolvedValueOnce({
        id: 'existing-tpl',
      });

      await expect(
        service.createFromPreset(accountId, {
          presetId: 'saas-product-launch',
          name: 'My Existing Template',
          status: 'ACTIVE',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('updateBuilder', () => {
    it('compiles extended Figma studio sections (header, coupon, columns, testimonial, social) cleanly', async () => {
      (prisma.template.findFirst as jest.Mock).mockResolvedValueOnce({
        id: 'tpl-1',
        accountId,
        status: 'DRAFT',
        previewText: 'Early preview note',
      });

      (prisma.template.update as jest.Mock).mockImplementation(
        async ({ data }) => ({
          id: 'tpl-1',
          name: 'Promo',
          subject: 'Sale',
          previewText: 'Early preview note',
          type: data.type,
          status: 'DRAFT',
          content: data.content,
          builderContent: data.builderContent,
          updatedAt: new Date(),
        }),
      );

      const preset = getTemplatePresetById('black-friday-vip')!;
      const updated = await service.updateBuilder(accountId, 'tpl-1', {
        builderContent: preset.builderContent,
      });

      expect(updated.content).toContain('Early preview note');
      expect(updated.content).toContain('BF10VIP');
      expect(updated.content).toContain('MockupHive');
    });
  });

  describe('sendTestEmail', () => {
    const validProvider = {
      id: 'prov-1',
      accountId,
      name: 'SES',
      type: 'AWS_SES',
      status: 'ACTIVE',
      deletedAt: null,
      credentials: encryptCredentials({
        region: 'us-east-1',
        accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
        secretAccessKey: 'secret',
      }),
    };

    it('throws BadRequestException when workspace has no verified sender identity', async () => {
      (prisma.template.findFirst as jest.Mock).mockResolvedValueOnce({
        id: 'tpl-1',
        accountId,
        subject: 'Hello {{firstName}}',
        content: '<p>Hi {{firstName}}</p>',
        previewText: 'Preview',
        deletedAt: null,
      });
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.sendTestEmail(accountId, 'tpl-1', {
          email: 'qa@mockuphive.com',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('renders Liquid personalization tags and dispatches test email via provider', async () => {
      const preset = getTemplatePresetById('black-friday-vip')!;
      (prisma.template.findFirst as jest.Mock).mockResolvedValueOnce({
        id: 'tpl-1',
        accountId,
        subject: preset.subject,
        content: preset.htmlContent,
        previewText: preset.previewText,
        deletedAt: null,
      });

      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValueOnce({
        id: 'snd-1',
        name: 'MockupHive',
        email: 'hello@mail.mockuphive.com',
        replyTo: 'support@mockuphive.com',
        status: 'VERIFIED',
        provider: validProvider,
      });

      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValueOnce({
        organizationName: 'MockupHive Studio',
      });

      const sendMock = jest.fn().mockResolvedValue({
        success: true,
        messageId: 'msg-test-999',
      });
      jest
        .spyOn(EmailProviderFactory, 'create')
        .mockReturnValue({ sendEmail: sendMock } as any);

      const res = await service.sendTestEmail(accountId, 'tpl-1', {
        email: 'nayeem@mockuphive.com',
      });

      expect(res.success).toBe(true);
      expect(res.messageId).toBe('msg-test-999');
      expect(sendMock).toHaveBeenCalledTimes(1);
      const sentPayload = sendMock.mock.calls[0][0];
      expect(sentPayload.subject).toContain('[TEST]');
      expect(sentPayload.subject).toContain('Alex');
      expect(sentPayload.html).toContain('BF10VIP');
      expect(sentPayload.html).toContain('/unsubscribe?preview=1');
    });
  });

  describe('analyzeEmailQuality', () => {
    it('gives Grade A to curated presets with valid unsubscribe and safe Gmail weight', () => {
      const preset = getTemplatePresetById('saas-product-launch')!;
      const html = generateEmailHtml(preset.builderContent, {
        previewText: preset.previewText,
      });
      const report = analyzeEmailQuality({
        subject: preset.subject,
        previewText: preset.previewText,
        htmlContent: html,
        textContent: preset.textContent,
        builderContent: preset.builderContent,
      });

      expect(report.grade).toBe('A');
      expect(report.score).toBeGreaterThanOrEqual(90);
      expect(report.gmailClipSafe).toBe(true);
    });

    it('compiles and renders every curated preset cleanly through Liquid without entity parse errors', () => {
      const engine = new TemplateEngineService();
      const presets = getTemplatePresets();
      expect(presets.length).toBeGreaterThan(0);

      for (const preset of presets) {
        const html = generateEmailHtml(preset.builderContent, {
          previewText: preset.previewText,
        });
        expect(html).not.toContain('&#039;there&#039;');
        expect(html).not.toContain('&#039;friend&#039;');

        const renderedSubject = engine.render(engine.compile(preset.subject), {
          firstName: '',
        });
        const renderedHtml = engine.render(engine.compile(html), {
          firstName: '',
          unsubscribe_url: 'https://marketing.olynex.space/unsubscribe?token=ok',
        });

        expect(renderedSubject).not.toContain('{{');
        expect(renderedHtml).not.toContain('{{firstName');
        expect(renderedHtml).toContain(
          'https://marketing.olynex.space/unsubscribe?token=ok',
        );
      }
    });
  });
});
