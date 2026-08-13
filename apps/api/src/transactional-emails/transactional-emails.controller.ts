import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { TransactionalEmailsService } from './transactional-emails.service';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentAccountId } from '../auth/decorators/current-account-id.decorator';

@Controller('transactional-emails')
@UseGuards(AuthGuard, WorkspaceGuard)
export class TransactionalEmailsController {
  constructor(
    private readonly transactionalEmailsService: TransactionalEmailsService,
  ) {}

  @Get()
  async getTransactionalEmails(
    @CurrentAccountId() accountId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));

    return this.transactionalEmailsService.getHistory(
      accountId,
      pageNumber,
      limitNumber,
    );
  }

  @Get(':id')
  async getTransactionalEmail(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.transactionalEmailsService.getOne(accountId, id);
  }
}
