import { Injectable } from '@nestjs/common';
import { prisma } from '@repo/database';

@Injectable()
export class DashboardService {
  async getSummary(accountId: string) {
    const [totalContacts, totalLists, totalCampaigns, emailsSent] =
      await Promise.all([
        prisma.contact.count({
          where: { accountId, deletedAt: null },
        }),
        prisma.list.count({
          where: { accountId, deletedAt: null },
        }),
        prisma.campaign.count({
          where: { accountId, deletedAt: null },
        }),
        prisma.campaignRecipient.count({
          where: { accountId, deliveryStatus: 'SENT' },
        }),
      ]);

    return {
      totalContacts,
      totalLists,
      totalCampaigns,
      emailsSent,
    };
  }

  async getRecentCampaigns(accountId: string) {
    const campaigns = await prisma.campaign.findMany({
      where: { accountId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        name: true,
        status: true,
        sentAt: true,
      },
    });

    return campaigns.map((c) => ({
      id: c.id,
      name: c.name,
      status: c.status,
      sentAt: c.sentAt ? c.sentAt.toISOString() : null,
    }));
  }

  async getRecentContacts(accountId: string) {
    const contacts = await prisma.contact.findMany({
      where: { accountId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        createdAt: true,
      },
    });

    return contacts.map((c) => ({
      id: c.id,
      name: [c.firstName, c.lastName].filter(Boolean).join(' ') || c.email,
      email: c.email,
      dateAdded: c.createdAt.toISOString(),
    }));
  }
}
