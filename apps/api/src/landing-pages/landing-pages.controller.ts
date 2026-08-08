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
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('landing-pages')
@UseGuards(AuthGuard)
export class LandingPagesController {
  constructor(private readonly landingPagesService: LandingPagesService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createLandingPageSchema))
    createDto: CreateLandingPageInput,
  ) {
    return this.landingPagesService.create(user.id, createDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryLandingPagesSchema))
    query: QueryLandingPagesInput,
  ) {
    return this.landingPagesService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.landingPagesService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateLandingPageSchema))
    updateDto: UpdateLandingPageInput,
  ) {
    return this.landingPagesService.update(user.id, id, updateDto);
  }

  @Get(':id/builder')
  getBuilder(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.landingPagesService.getBuilder(user.id, id);
  }

  @Patch(':id/builder')
  updateBuilder(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateLandingPageBuilderSchema))
    updateDto: UpdateLandingPageBuilderInput,
  ) {
    return this.landingPagesService.updateBuilder(user.id, id, updateDto);
  }

  @Post(':id/publish')
  publish(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.landingPagesService.publish(user.id, id);
  }

  @Post(':id/archive')
  archive(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.landingPagesService.archive(user.id, id);
  }

  @Post(':id/duplicate')
  duplicate(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.landingPagesService.duplicate(user.id, id);
  }

  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.landingPagesService.remove(user.id, id);
  }
}
