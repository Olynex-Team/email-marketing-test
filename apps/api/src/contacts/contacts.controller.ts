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
  Res,
  NotFoundException,
} from '@nestjs/common';
import type { Response } from 'express';
import { ContactsService } from './contacts.service';
import type {
  CreateContactDto,
  UpdateContactDto,
  QueryContactsDto,
  BulkDeleteDto,
  ExportContactsDto,
} from './dto/contacts.dto';
import {
  createContactSchema,
  updateContactSchema,
  queryContactsSchema,
  bulkDeleteSchema,
  exportContactsSchema,
} from './dto/contacts.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadedFile, UseInterceptors } from '@nestjs/common';
import { diskStorage } from 'multer';
import { extname, resolve } from 'path';
import * as fs from 'fs';

// Ensure uploads directory exists — use absolute path so the worker can find files
const uploadDir = resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

@Controller('contacts')
@UseGuards(AuthGuard)
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createContactSchema))
    createContactDto: CreateContactDto,
  ) {
    // Note: Assuming user object has id mapping to accountId for this MVP
    return this.contactsService.create(user.id, createContactDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryContactsSchema)) query: QueryContactsDto,
  ) {
    return this.contactsService.findAll(user.id, query);
  }

  // ── Import routes MUST come before :id wildcard ──────────────────────
  @Post('import')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadDir,
        filename: (req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(
            null,
            `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`,
          );
        },
      }),
    }),
  )
  async importContacts(
    @CurrentUser() user: { id: string },
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
  ) {
    if (!file) {
      return { success: false, message: 'No CSV file uploaded' };
    }

    // Parse mappings from body since it's multipart/form-data
    let mappings = {};
    if (body.mappings) {
      try {
        mappings = JSON.parse(body.mappings);
      } catch (e) {
        return { success: false, message: 'Invalid mappings JSON' };
      }
    }

    // Resolve to absolute path so the worker (running from a different CWD) can find it
    const absolutePath = resolve(file.path);
    return this.contactsService.importContacts(user.id, absolutePath, mappings);
  }

  @Get('import/:jobId')
  getImportStatus(
    @CurrentUser() user: { id: string },
    @Param('jobId') jobId: string,
  ) {
    return this.contactsService.getImportStatus(user.id, jobId);
  }

  // ── Export routes MUST come before :id wildcard ──────────────────────
  @Post('export')
  exportContacts(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(exportContactsSchema))
    exportContactsDto: ExportContactsDto,
  ) {
    return this.contactsService.exportContacts(user.id, exportContactsDto?.ids);
  }

  @Get('export/:jobId')
  getExportStatus(
    @CurrentUser() user: { id: string },
    @Param('jobId') jobId: string,
  ) {
    return this.contactsService.getExportStatus(user.id, jobId);
  }

  @Get('export/:jobId/download')
  async downloadExport(
    @CurrentUser() user: { id: string },
    @Param('jobId') jobId: string,
    @Res() res: Response,
  ) {
    const filePath = await this.contactsService.getExportFile(user.id, jobId);
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Export file not found on disk');
    }
    return res.download(filePath, 'contacts.csv');
  }

  // ── Bulk operations ──────────────────────────────────────────────────
  @Post('bulk-delete')
  bulkDelete(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(bulkDeleteSchema))
    bulkDeleteDto: BulkDeleteDto,
  ) {
    return this.contactsService.bulkDelete(user.id, bulkDeleteDto.ids);
  }

  // ── Wildcard :id routes MUST be last ─────────────────────────────────
  @Get(':id')
  findOne(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.contactsService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateContactSchema))
    updateContactDto: UpdateContactDto,
  ) {
    return this.contactsService.update(user.id, id, updateContactDto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.contactsService.remove(user.id, id);
  }
}
