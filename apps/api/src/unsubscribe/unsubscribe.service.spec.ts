import { Test, TestingModule } from '@nestjs/testing';
import { UnsubscribeService } from './unsubscribe.service';
import { BadRequestException } from '@nestjs/common';
import { prisma } from '@repo/database';
import * as unsubscribeCrypto from '@repo/email';

jest.mock('@repo/database', () => ({
  ContactStatus: {
    SUBSCRIBED: 'SUBSCRIBED',
    UNSUBSCRIBED: 'UNSUBSCRIBED',
    BOUNCED: 'BOUNCED',
    COMPLAINED: 'COMPLAINED',
    PENDING: 'PENDING',
  },
  TrackingEventType: {
    UNSUBSCRIBED: 'UNSUBSCRIBED',
  },
  TrackingSource: {
    SYSTEM: 'SYSTEM',
  },
  prisma: {
    contact: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    suppressionRecord: {
      findFirst: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
    trackingEvent: {
      create: jest.fn(),
    },
  },
}));

jest.mock('@repo/email', () => ({
  verifyUnsubscribeToken: jest.fn(),
}));

describe('UnsubscribeService', () => {
  let service: UnsubscribeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UnsubscribeService],
    }).compile();

    service = module.get<UnsubscribeService>(UnsubscribeService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should successfully unsubscribe a contact by creating a new suppression record', async () => {
    (unsubscribeCrypto.verifyUnsubscribeToken as jest.Mock).mockReturnValue({
      accountId: 'acc_1',
      contactId: 'con_1',
      purpose: 'MARKETING_UNSUBSCRIBE',
    });

    (prisma.contact.findUnique as jest.Mock).mockResolvedValue({
      id: 'con_1',
      accountId: 'acc_1',
      email: 'user@example.com',
    });

    (prisma.suppressionRecord.findFirst as jest.Mock).mockResolvedValue(null);
    (prisma.suppressionRecord.create as jest.Mock).mockResolvedValue({ id: 'supp_1' });

    const result = await service.unsubscribe('valid_token');

    expect(result).toEqual({ success: true });
    expect(prisma.suppressionRecord.create).toHaveBeenCalledWith({
      data: {
        accountId: 'acc_1',
        email: 'user@example.com',
        reason: 'UNSUBSCRIBED',
        source: 'API',
        active: true,
        contactId: 'con_1',
      },
    });
    expect(prisma.suppressionRecord.update).not.toHaveBeenCalled();
  });

  it('should be idempotent and update existing suppression record if found', async () => {
    (unsubscribeCrypto.verifyUnsubscribeToken as jest.Mock).mockReturnValue({
      accountId: 'acc_1',
      contactId: 'con_1',
      purpose: 'MARKETING_UNSUBSCRIBE',
    });

    (prisma.contact.findUnique as jest.Mock).mockResolvedValue({
      id: 'con_1',
      accountId: 'acc_1',
      email: 'user@example.com',
    });

    (prisma.suppressionRecord.findFirst as jest.Mock).mockResolvedValue({
      id: 'supp_existing',
      email: 'user@example.com',
    });

    const result = await service.unsubscribe('valid_token');

    expect(result).toEqual({ success: true });
    expect(prisma.suppressionRecord.update).toHaveBeenCalledWith({
      where: { id: 'supp_existing' },
      data: {
        reason: 'UNSUBSCRIBED',
        source: 'API',
        active: true,
        contactId: 'con_1',
      },
    });
    expect(prisma.suppressionRecord.create).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException if token is invalid or expired', async () => {
    (unsubscribeCrypto.verifyUnsubscribeToken as jest.Mock).mockImplementation(() => {
      throw new Error('Token expired');
    });

    await expect(service.unsubscribe('bad_token')).rejects.toThrow(BadRequestException);
    await expect(service.unsubscribe('bad_token')).rejects.toThrow('Invalid or expired unsubscribe token');
  });

  it('should throw BadRequestException if contact is not found (cross-account defense)', async () => {
    (unsubscribeCrypto.verifyUnsubscribeToken as jest.Mock).mockReturnValue({
      accountId: 'acc_1',
      contactId: 'con_missing',
      purpose: 'MARKETING_UNSUBSCRIBE',
    });

    (prisma.contact.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(service.unsubscribe('valid_token')).rejects.toThrow(BadRequestException);
    await expect(service.unsubscribe('valid_token')).rejects.toThrow('Contact not found');

    expect(prisma.suppressionRecord.create).not.toHaveBeenCalled();
    expect(prisma.suppressionRecord.update).not.toHaveBeenCalled();
  });
});
