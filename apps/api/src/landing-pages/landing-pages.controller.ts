import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { LandingPagesService } from './landing-pages.service';
import {
  createLandingPageSchema,
  updateLandingPageSchema,
  updateLandingPageBuilderSchema,
  queryLandingPagesSchema,
} from '@repo/validation';
import type {
  CreateLandingPageInput,
  UpdateLandingPageInput,
  UpdateLandingPageBuilderInput,
  QueryLandingPagesInput,
} from '@repo/validation';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('landing-pages')
@UseGuards(AuthGuard, WorkspaceGuard)
export class LandingPagesController {
  constructor(private readonly landingPagesService: LandingPagesService) {}

  @Post()
  create(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createLandingPageSchema))
    createDto: CreateLandingPageInput,
  ) {
    return this.landingPagesService.create(accountId, createDto);
  }

  @Get()
  findAll(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryLandingPagesSchema))
    query: QueryLandingPagesInput,
  ) {
    return this.landingPagesService.findAll(accountId, query);
  }

  @Get(':id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.landingPagesService.findOne(accountId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateLandingPageSchema))
    updateDto: UpdateLandingPageInput,
  ) {
    return this.landingPagesService.update(accountId, id, updateDto);
  }

  @Get(':id/builder')
  getBuilder(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.landingPagesService.getBuilder(accountId, id);
  }

  @Patch(':id/builder')
  updateBuilder(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateLandingPageBuilderSchema))
    updateDto: UpdateLandingPageBuilderInput,
  ) {
    return this.landingPagesService.updateBuilder(accountId, id, updateDto);
  }

  @Post(':id/publish')
  publish(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.landingPagesService.publish(accountId, id);
  }

  @Post(':id/archive')
  archive(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.landingPagesService.archive(accountId, id);
  }

  @Post(':id/duplicate')
  duplicate(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.landingPagesService.duplicate(accountId, id);
  }

  @Delete(':id')
  remove(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.landingPagesService.remove(accountId, id);
  }
}
