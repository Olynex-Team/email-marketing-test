import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { prisma, Prisma, ContactStatus } from '@repo/database';
import type {
  CreateSegmentDto,
  UpdateSegmentDto,
  QuerySegmentsDto,
  PreviewSegmentRulesDto,
  QuerySegmentContactsDto,
  SegmentRulesDto,
} from './dto/segments.dto';

@Injectable()
export class SegmentsService {
  /**
   * Rule Evaluation Engine:
   * Translates segment rule definitions into Prisma ContactWhereInput filters.
   */
  buildWhereClause(
    accountId: string,
    rules: SegmentRulesDto,
  ): Prisma.ContactWhereInput {
    const baseWhere: Prisma.ContactWhereInput = {
      accountId,
      deletedAt: null,
    };

    if (!rules || !rules.conditions || rules.conditions.length === 0) {
      return baseWhere;
    }

    const conditionFilters: Prisma.ContactWhereInput[] = [];

    for (const condition of rules.conditions) {
      const { field, operator, value = '' } = condition;

      switch (field) {
        case 'email':
        case 'firstName':
        case 'lastName':
        case 'company': {
          if (operator === 'EQUALS') {
            conditionFilters.push({
              [field]: { equals: value, mode: 'insensitive' },
            });
          } else if (operator === 'NOT_EQUALS') {
            conditionFilters.push({
              [field]: { not: { equals: value, mode: 'insensitive' } },
            });
          } else if (operator === 'CONTAINS') {
            conditionFilters.push({
              [field]: { contains: value, mode: 'insensitive' },
            });
          } else if (operator === 'NOT_CONTAINS') {
            conditionFilters.push({
              NOT: { [field]: { contains: value, mode: 'insensitive' } },
            });
          } else if (operator === 'STARTS_WITH') {
            conditionFilters.push({
              [field]: { startsWith: value, mode: 'insensitive' },
            });
          } else if (operator === 'ENDS_WITH') {
            conditionFilters.push({
              [field]: { endsWith: value, mode: 'insensitive' },
            });
          } else if (operator === 'IS_EMPTY') {
            conditionFilters.push({
              OR: [{ [field]: null }, { [field]: { equals: '' } }],
            });
          } else if (operator === 'IS_NOT_EMPTY') {
            conditionFilters.push({
              AND: [{ [field]: { not: null } }, { [field]: { not: '' } }],
            });
          }
          break;
        }

        case 'status': {
          if (operator === 'EQUALS' && value) {
            conditionFilters.push({
              status: value as ContactStatus,
            });
          } else if (operator === 'NOT_EQUALS' && value) {
            conditionFilters.push({
              status: { not: value as ContactStatus },
            });
          }
          break;
        }

        case 'list': {
          if (operator === 'IN_LIST' && value) {
            conditionFilters.push({
              lists: {
                some: {
                  listId: value,
                },
              },
            });
          } else if (operator === 'NOT_IN_LIST' && value) {
            conditionFilters.push({
              lists: {
                none: {
                  listId: value,
                },
              },
            });
          }
          break;
        }

        case 'tag': {
          if (operator === 'HAS_TAG' && value) {
            conditionFilters.push({
              tags: {
                some: {
                  tagId: value,
                },
              },
            });
          } else if (operator === 'DOES_NOT_HAVE_TAG' && value) {
            conditionFilters.push({
              tags: {
                none: {
                  tagId: value,
                },
              },
            });
          }
          break;
        }

        case 'phone': {
          const phoneFilter = this.buildNullableTextCondition(
            'phone',
            operator,
            value,
          );
          if (phoneFilter) {
            conditionFilters.push(phoneFilter);
          }
          break;
        }

        case 'createdAt':
        case 'lastEngagedAt': {
          const targetCol = field === 'lastEngagedAt' ? 'lastEngagedAt' : 'createdAt';
          if (operator === 'WITHIN_LAST_DAYS') {
            const days = Math.max(1, parseInt(value || '30', 10) || 30);
            const cutoff = new Date(Date.now() - days * 86400000);
            conditionFilters.push({ [targetCol]: { gte: cutoff } });
          } else if (operator === 'AFTER' && value) {
            const dt = new Date(value);
            if (!isNaN(dt.getTime())) {
              conditionFilters.push({ [targetCol]: { gte: dt } });
            }
          } else if (operator === 'BEFORE' && value) {
            const dt = new Date(value);
            if (!isNaN(dt.getTime())) {
              conditionFilters.push({ [targetCol]: { lte: dt } });
            }
          } else if (operator === 'IS_EMPTY') {
            conditionFilters.push({ [targetCol]: null });
          } else if (operator === 'IS_NOT_EMPTY') {
            conditionFilters.push({ [targetCol]: { not: null } });
          }
          break;
        }

        case 'campaignActivity': {
          if (operator === 'OPENED_ANY') {
            conditionFilters.push({
              trackingEvents: { some: { type: 'OPENED' } },
            });
          } else if (operator === 'CLICKED_ANY') {
            conditionFilters.push({
              trackingEvents: { some: { type: 'CLICKED' } },
            });
          } else if (operator === 'OPENED_CAMPAIGN' && value) {
            conditionFilters.push({
              trackingEvents: { some: { type: 'OPENED', campaignId: value } },
            });
          } else if (operator === 'NOT_OPENED_CAMPAIGN' && value) {
            conditionFilters.push({
              trackingEvents: { none: { type: 'OPENED', campaignId: value } },
            });
          } else if (operator === 'CLICKED_CAMPAIGN' && value) {
            conditionFilters.push({
              trackingEvents: { some: { type: 'CLICKED', campaignId: value } },
            });
          }
          break;
        }

        case 'customField': {
          const key = (condition as any).customFieldKey?.trim();
          if (key) {
            if (operator === 'IS_EMPTY') {
              conditionFilters.push({
                OR: [
                  { customFields: { equals: Prisma.DbNull } },
                  { customFields: { path: [key], equals: Prisma.JsonNull } },
                ],
              });
            } else if (operator === 'IS_NOT_EMPTY') {
              conditionFilters.push({
                NOT: { customFields: { equals: Prisma.DbNull } },
                customFields: { path: [key], not: Prisma.JsonNull },
              });
            } else if (operator === 'EQUALS' && value) {
              conditionFilters.push({
                customFields: { path: [key], equals: value },
              });
            } else if (operator === 'NOT_EQUALS' && value) {
              conditionFilters.push({
                NOT: { customFields: { path: [key], equals: value } },
              });
            } else if (operator === 'CONTAINS' && value) {
              conditionFilters.push({
                customFields: { path: [key], string_contains: value },
              });
            }
          }
          break;
        }

        default:
          break;
      }
    }

    if (conditionFilters.length === 0) {
      return baseWhere;
    }

    if (rules.matchType === 'OR') {
      return {
        AND: [baseWhere, { OR: conditionFilters }],
      };
    }

    return {
      AND: [baseWhere, ...conditionFilters],
    };
  }

  private buildNullableTextCondition(
    field: 'phone',
    operator: string,
    value: string,
  ): Prisma.ContactWhereInput | null {
    switch (operator) {
      case 'EQUALS':
        return { [field]: { equals: value, mode: 'insensitive' } };
      case 'NOT_EQUALS':
        return { NOT: { [field]: { equals: value, mode: 'insensitive' } } };
      case 'CONTAINS':
        return { [field]: { contains: value, mode: 'insensitive' } };
      case 'NOT_CONTAINS':
        return { NOT: { [field]: { contains: value, mode: 'insensitive' } } };
      case 'STARTS_WITH':
        return { [field]: { startsWith: value, mode: 'insensitive' } };
      case 'ENDS_WITH':
        return { [field]: { endsWith: value, mode: 'insensitive' } };
      case 'IS_EMPTY':
        return { OR: [{ [field]: null }, { [field]: '' }] };
      case 'IS_NOT_EMPTY':
        return { AND: [{ [field]: { not: null } }, { [field]: { not: '' } }] };
      default:
        return null;
    }
  }

  async create(accountId: string, dto: CreateSegmentDto) {
    const existing = await prisma.segment.findFirst({
      where: {
        accountId,
        name: dto.name,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        'A segment with this name already exists in your account.',
      );
    }

    const segment = await prisma.segment.create({
      data: {
        accountId,
        name: dto.name,
        description: dto.description || null,
        rules: dto.rules as unknown as Prisma.InputJsonValue,
      },
    });

    const where = this.buildWhereClause(
      accountId,
      dto.rules as SegmentRulesDto,
    );
    const totalContacts = await prisma.contact.count({ where });

    return {
      ...segment,
      totalContacts,
    };
  }

  async findAll(accountId: string, query: QuerySegmentsDto) {
    const { page = 1, limit = 10, search, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.SegmentWhereInput = {
      accountId,
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, segments] = await Promise.all([
      prisma.segment.count({ where }),
      prisma.segment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    // Compute dynamic contact count for each segment in the page
    const segmentsWithCounts = await Promise.all(
      segments.map(async (segment) => {
        const rules = segment.rules as unknown as SegmentRulesDto;
        const contactWhere = this.buildWhereClause(accountId, rules);
        const totalContacts = await prisma.contact.count({
          where: contactWhere,
        });

        return {
          ...segment,
          totalContacts,
        };
      }),
    );

    return {
      data: segmentsWithCounts,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(accountId: string, id: string) {
    const segment = await prisma.segment.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!segment) {
      throw new NotFoundException('Segment not found.');
    }

    const rules = segment.rules as unknown as SegmentRulesDto;
    const contactWhere = this.buildWhereClause(accountId, rules);
    const totalContacts = await prisma.contact.count({ where: contactWhere });

    return {
      ...segment,
      totalContacts,
    };
  }

  async update(accountId: string, id: string, dto: UpdateSegmentDto) {
    const segment = await prisma.segment.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!segment) {
      throw new NotFoundException('Segment not found.');
    }

    if (dto.name && dto.name !== segment.name) {
      const existing = await prisma.segment.findFirst({
        where: {
          accountId,
          name: dto.name,
          deletedAt: null,
          NOT: { id },
        },
      });

      if (existing) {
        throw new ConflictException(
          'A segment with this name already exists in your account.',
        );
      }
    }

    const updated = await prisma.segment.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.rules
          ? { rules: dto.rules as unknown as Prisma.InputJsonValue }
          : {}),
        ...(dto.status ? { status: dto.status } : {}),
      },
    });

    const currentRules = (dto.rules ||
      updated.rules) as unknown as SegmentRulesDto;
    const contactWhere = this.buildWhereClause(accountId, currentRules);
    const totalContacts = await prisma.contact.count({ where: contactWhere });

    return {
      ...updated,
      totalContacts,
    };
  }

  async remove(accountId: string, id: string) {
    const segment = await prisma.segment.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!segment) {
      throw new NotFoundException('Segment not found.');
    }

    // Soft delete segment with unique name release
    const softDeletedName = `${segment.name}_deleted_${Date.now()}`;
    await prisma.segment.update({
      where: { id },
      data: {
        name: softDeletedName,
        deletedAt: new Date(),
      },
    });

    return { message: 'Segment deleted successfully.' };
  }

  async previewRules(accountId: string, dto: PreviewSegmentRulesDto) {
    const { rules, page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;

    const baseRuleWhere = this.buildWhereClause(accountId, rules);

    const where: Prisma.ContactWhereInput = search
      ? {
          AND: [
            baseRuleWhere,
            {
              OR: [
                { email: { contains: search, mode: 'insensitive' } },
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { company: { contains: search, mode: 'insensitive' } },
              ],
            },
          ],
        }
      : baseRuleWhere;

    const [total, contacts] = await Promise.all([
      prisma.contact.count({ where }),
      prisma.contact.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tags: {
            include: {
              tag: true,
            },
          },
          lists: {
            include: {
              list: true,
            },
          },
        },
      }),
    ]);

    return {
      data: contacts,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getSegmentContacts(
    accountId: string,
    id: string,
    query: QuerySegmentContactsDto,
  ) {
    const segment = await prisma.segment.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!segment) {
      throw new NotFoundException('Segment not found.');
    }

    const rules = segment.rules as unknown as SegmentRulesDto;
    return this.previewRules(accountId, {
      rules,
      page: query.page,
      limit: query.limit,
      search: query.search,
    });
  }

  async getFilterOptions(accountId: string) {
    const [lists, tags] = await Promise.all([
      prisma.list.findMany({
        where: {
          accountId,
          deletedAt: null,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
        },
        orderBy: { name: 'asc' },
      }),
      prisma.tag.findMany({
        where: {
          accountId,
          deletedAt: null,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
          color: true,
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    return {
      lists,
      tags,
    };
  }
}
