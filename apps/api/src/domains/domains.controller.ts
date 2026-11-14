import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  Patch,
} from '@nestjs/common';
import { DomainsService } from './domains.service';
import { DnsVerificationService } from './dns-verification.service';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentAccountId } from '../auth/decorators/current-account-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { createDomainSchema, updateDomainSchema } from '@repo/validation';
import type { CreateDomainInput, UpdateDomainInput } from '@repo/validation';
import { ThrottlerGuard } from '@nestjs/throttler';

@Controller('domains')
@UseGuards(AuthGuard, WorkspaceGuard)
export class DomainsController {
  constructor(
    private readonly domainsService: DomainsService,
    private readonly dnsVerificationService: DnsVerificationService,
  ) {}

  @Post()
  async createDomain(
    @CurrentAccountId() accountId: string,
    @Body(new ZodValidationPipe(createDomainSchema)) body: CreateDomainInput,
  ) {
    const data = await this.domainsService.createDomain(accountId, body);
    return { success: true, data };
  }

  @Get()
  async getDomains(@CurrentAccountId() accountId: string) {
    const data = await this.domainsService.getDomains(accountId);
    return { success: true, data };
  }

  @Get(':id')
  async getDomain(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    const data = await this.domainsService.getDomain(accountId, id);
    return { success: true, data };
  }

  @Get(':id/dns-records')
  async getDnsRecords(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    const data = await this.domainsService.getDnsRecords(accountId, id);
    return { success: true, data };
  }

  @Post(':id/verify')
  @UseGuards(ThrottlerGuard)
  async verifyDomain(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    const data = await this.dnsVerificationService.verifyOwnership(
      accountId,
      id,
    );
    return { success: true, data };
  }

  @Post(':id/check-dns')
  @UseGuards(ThrottlerGuard)
  async checkDns(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    const data = await this.dnsVerificationService.scanDns(accountId, id);
    return { success: true, data };
  }

  @Post(':id/mail-from')
  @UseGuards(ThrottlerGuard)
  async configureMailFrom(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
    @Body() body: { subdomain?: string },
  ) {
    const data = await this.domainsService.configureMailFrom(
      accountId,
      id,
      body?.subdomain,
    );
    return { success: true, data };
  }

  @Patch(':id')
  async updateDomain(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateDomainSchema)) body: UpdateDomainInput,
  ) {
    const data = await this.domainsService.updateDomain(accountId, id, body);
    return { success: true, data };
  }

  @Delete(':id')
  async deleteDomain(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    await this.domainsService.deleteDomain(accountId, id);
    return { success: true };
  }
}
