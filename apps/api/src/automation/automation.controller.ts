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
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('automation/workflows')
@UseGuards(AuthGuard, WorkspaceGuard)
export class AutomationController {
  constructor(private readonly automationService: AutomationService) {}

  @Post()
  createWorkflow(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createWorkflowSchema)) dto: CreateWorkflowDto,
  ) {
    return this.automationService.createWorkflow(accountId, dto);
  }

  @Get()
  getWorkflows(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryWorkflowsSchema))
    query: QueryWorkflowsDto,
  ) {
    return this.automationService.findWorkflows(accountId, query);
  }

  @Get(':id')
  getWorkflow(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.automationService.findOneWorkflow(accountId, id);
  }

  @Put(':id')
  updateWorkflow(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateWorkflowSchema)) dto: UpdateWorkflowDto,
  ) {
    return this.automationService.updateWorkflow(accountId, id, dto);
  }

  @Put(':id/graph')
  saveDraftGraph(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(saveWorkflowGraphSchema))
    dto: SaveWorkflowGraphDto,
  ) {
    return this.automationService.saveDraftGraph(accountId, id, dto);
  }

  @Post(':id/publish')
  publishWorkflow(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.automationService.publishWorkflow(accountId, id);
  }

  @Post(':id/pause')
  pauseWorkflow(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.automationService.pauseWorkflow(accountId, id);
  }

  @Post(':id/resume')
  resumeWorkflow(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.automationService.resumeWorkflow(accountId, id);
  }

  @Delete(':id')
  deleteWorkflow(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.automationService.deleteWorkflow(accountId, id);
  }

  @Post(':id/duplicate')
  duplicateWorkflow(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.automationService.duplicateWorkflow(accountId, id);
  }

  @Post(':id/enroll')
  enrollContact(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(enrollContactSchema)) dto: EnrollContactDto,
  ) {
    return this.automationService.enrollContact(accountId, id, dto);
  }

  @Get(':id/executions')
  getExecutions(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryWorkflowExecutionsSchema))
    query: QueryWorkflowExecutionsDto,
  ) {
    return this.automationService.listExecutions(accountId, id, query);
  }

  @Get(':id/executions/:executionId')
  getExecutionDetail(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Param('executionId') executionId: string,
  ) {
    return this.automationService.getExecutionDetail(accountId, id, executionId);
  }

  @Get(':id/stats')
  getStats(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.automationService.getWorkflowStats(accountId, id);
  }
}
