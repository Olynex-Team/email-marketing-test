import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { AutomationService } from './automation.service';
import {
  createWorkflowSchema,
  updateWorkflowSchema,
  saveWorkflowGraphSchema,
  enrollContactSchema,
  queryWorkflowsSchema,
  queryWorkflowExecutionsSchema,
} from './dto/automation.dto';
import type {
  CreateWorkflowDto,
  UpdateWorkflowDto,
  SaveWorkflowGraphDto,
  EnrollContactDto,
  QueryWorkflowsDto,
  QueryWorkflowExecutionsDto,
} from './dto/automation.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('automation/workflows')
@UseGuards(AuthGuard)
export class AutomationController {
  constructor(private readonly automationService: AutomationService) {}

  @Post()
  createWorkflow(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createWorkflowSchema)) dto: CreateWorkflowDto,
  ) {
    return this.automationService.createWorkflow(user.id, dto);
  }

  @Get()
  getWorkflows(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryWorkflowsSchema)) query: QueryWorkflowsDto,
  ) {
    return this.automationService.findWorkflows(user.id, query);
  }

  @Get(':id')
  getWorkflow(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.automationService.findOneWorkflow(user.id, id);
  }

  @Put(':id')
  updateWorkflow(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateWorkflowSchema)) dto: UpdateWorkflowDto,
  ) {
    return this.automationService.updateWorkflow(user.id, id, dto);
  }

  @Put(':id/graph')
  saveDraftGraph(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(saveWorkflowGraphSchema)) dto: SaveWorkflowGraphDto,
  ) {
    return this.automationService.saveDraftGraph(user.id, id, dto);
  }

  @Post(':id/publish')
  publishWorkflow(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.automationService.publishWorkflow(user.id, id);
  }

  @Post(':id/pause')
  pauseWorkflow(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.automationService.pauseWorkflow(user.id, id);
  }

  @Post(':id/resume')
  resumeWorkflow(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.automationService.resumeWorkflow(user.id, id);
  }

  @Delete(':id')
  deleteWorkflow(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.automationService.deleteWorkflow(user.id, id);
  }

  @Post(':id/duplicate')
  duplicateWorkflow(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.automationService.duplicateWorkflow(user.id, id);
  }

  @Post(':id/enroll')
  enrollContact(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(enrollContactSchema)) dto: EnrollContactDto,
  ) {
    return this.automationService.enrollContact(user.id, id, dto);
  }

  @Get(':id/executions')
  getExecutions(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryWorkflowExecutionsSchema)) query: QueryWorkflowExecutionsDto,
  ) {
    return this.automationService.listExecutions(user.id, id, query);
  }

  @Get(':id/executions/:executionId')
  getExecutionDetail(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Param('executionId') executionId: string,
  ) {
    return this.automationService.getExecutionDetail(user.id, id, executionId);
  }

  @Get(':id/stats')
  getStats(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.automationService.getWorkflowStats(user.id, id);
  }
}
