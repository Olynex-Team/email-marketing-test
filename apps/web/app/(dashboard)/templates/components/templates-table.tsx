'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  Plus,
  MoreHorizontal,
  Eye,
  Edit2,
  Trash2,
  Copy,
  Archive,
  LayoutTemplate,
  FileText,
  LayoutGrid,
  List,
  Send,
  RotateCcw,
  Pencil,
} from 'lucide-react';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@repo/ui/components/select';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@repo/ui/components/table';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@repo/ui/components/dropdown-menu';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@repo/ui/components/alert-dialog';
import { toast } from '@repo/ui/hooks/use-toast';
import { analyzeEmailQuality } from '@repo/validation';
import {
  EmailThumbnailFrame,
  FeaturedPresetsStrip,
  TemplateGalleryDialog,
} from '../../../../components/templates';
import { TestEmailDialog } from '../../../../components/email-builder';
import { TemplateDialog } from './template-dialog';
import { TemplatePreviewDialog } from './template-preview-dialog';
import {
  deleteTemplate,
  duplicateTemplate,
  getTemplatePreview,
  sendTemplateTestEmail,
  updateTemplate,
} from '../../../../lib/actions/templates';
import type { TemplateSummary, TemplatesResponse } from '../types';

interface TemplatesTableProps {
  initialData: TemplatesResponse;
  initialSearch?: string;
  initialStatus?: string;
  initialType?: string;
}

interface TemplateActionsMenuProps {
  template: TemplateSummary;
  duplicatingId: string | null;
  onOpenPreview: (tpl: TemplateSummary) => void;
  onOpenTest: (tpl: TemplateSummary) => void;
  onEditSettings: (tpl: TemplateSummary) => void;
  onDuplicate: (tpl: TemplateSummary) => void;
  onArchive: (tpl: TemplateSummary) => void;
  onDelete: (tpl: TemplateSummary) => void;
  buttonSize?: 'sm' | 'md';
}

function getEditorHref(tpl: TemplateSummary): string {
  return tpl.type === 'BUILDER'
    ? `/templates/${tpl.id}/builder`
    : `/templates/${tpl.id}`;
}

function formatShortDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function TemplateActionsMenu({
  template,
  duplicatingId,
  onOpenPreview,
  onOpenTest,
  onEditSettings,
  onDuplicate,
  onArchive,
  onDelete,
  buttonSize = 'sm',
}: TemplateActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Actions for ${template.name}`}
          className={
            buttonSize === 'sm'
              ? 'h-7 w-7 text-muted-foreground hover:text-foreground shrink-0'
              : 'h-8 w-8 text-muted-foreground hover:text-foreground shrink-0'
          }
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem asChild>
          <Link
            href={`/templates/${template.id}/builder`}
            className="flex items-center gap-2 cursor-pointer font-medium"
          >
            <Pencil className="h-3.5 w-3.5 text-primary" />
            <span>Open Visual Studio</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link
            href={`/templates/${template.id}`}
            className="flex items-center gap-2 cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Details &amp; HTML</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onOpenPreview(template)}
          className="flex items-center gap-2 cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
          <span>Quick Preview</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onOpenTest(template)}
          className="flex items-center gap-2 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5 text-muted-foreground" />
          <span>Send Test Email</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => onEditSettings(template)}
          className="flex items-center gap-2 cursor-pointer"
        >
          <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
          <span>Edit Settings</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onDuplicate(template)}
          disabled={duplicatingId === template.id}
          className="flex items-center gap-2 cursor-pointer"
        >
          <Copy className="h-3.5 w-3.5 text-muted-foreground" />
          <span>
            {duplicatingId === template.id ? 'Duplicating...' : 'Duplicate'}
          </span>
        </DropdownMenuItem>
        {template.status !== 'ARCHIVED' && (
          <DropdownMenuItem
            onClick={() => onArchive(template)}
            className="flex items-center gap-2 cursor-pointer"
          >
            <Archive className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Archive</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => onDelete(template)}
          className="flex items-center gap-2 text-destructive-text focus:text-destructive-text cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Delete</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TemplatesTable({
  initialData,
  initialSearch = '',
  initialStatus = '',
  initialType = '',
}: TemplatesTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(initialSearch);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedTemplate, setSelectedTemplate] =
    useState<TemplateSummary | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryPresetId, setGalleryPresetId] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState<TemplateSummary | null>(
    null,
  );
  const [testTarget, setTestTarget] = useState<TemplateSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TemplateSummary | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<TemplateSummary | null>(
    null,
  );
  const [isArchiving, setIsArchiving] = useState(false);

  const templates = initialData.data || [];
  const meta = initialData.meta || {
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  };
  const hasFilters = Boolean(initialSearch || initialStatus || initialType);

  const updateFilters = (newParams: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    router.push(`/templates?${params.toString()}`);
  };

  const handleOpenGallery = (presetId: string | null = null) => {
    setGalleryPresetId(presetId);
    setGalleryOpen(true);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ search: search.trim() || undefined, page: '1' });
  };

  const handleResetFilters = () => {
    setSearch('');
    router.push('/templates');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await deleteTemplate(deleteTarget.id);
      if (res.success) {
        toast.success(`Template "${deleteTarget.name}" deleted.`);
        router.refresh();
      } else {
        toast.error(res.error || 'Failed to delete template.');
      }
    } catch {
      toast.error('An error occurred while deleting the template.');
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return;
    setIsArchiving(true);
    try {
      const res = await updateTemplate(archiveTarget.id, {
        status: 'ARCHIVED',
      });
      if (res.success) {
        toast.success(`Template "${archiveTarget.name}" archived.`);
        router.refresh();
      } else {
        toast.error(res.error || 'Failed to archive template.');
      }
    } catch {
      toast.error('An error occurred while archiving the template.');
    } finally {
      setIsArchiving(false);
      setArchiveTarget(null);
    }
  };

  const handleDuplicate = async (template: TemplateSummary) => {
    setDuplicatingId(template.id);
    try {
      const res = await duplicateTemplate(template.id);
      if (res.success && res.data) {
        toast.success(`Created "${res.data.name}" as a copy.`);
        router.refresh();
      } else {
        toast.error(res.error || 'Failed to duplicate template.');
      }
    } catch {
      toast.error('An error occurred while duplicating the template.');
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleOpenPreview = async (tpl: TemplateSummary) => {
    if (tpl.content) {
      setPreviewTarget(tpl);
      return;
    }
    const res = await getTemplatePreview(tpl.id);
    if (res.success && res.data) {
      setPreviewTarget({ ...tpl, content: res.data.content });
    } else {
      toast.error(res.error || 'Failed to load template preview.');
    }
  };

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        title="Templates"
        description="Design and manage reusable email layouts for campaigns and automations."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleOpenGallery(null)}
              className="gap-1.5"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Template Gallery</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setSelectedTemplate(null);
                setDialogOpen(true);
              }}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>New Template</span>
            </Button>
          </>
        }
      />

      <FeaturedPresetsStrip onOpenGallery={handleOpenGallery} />

      <section className="space-y-4">
        {/* Saved Library Header + Filter Toolbar */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                Saved templates
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                ({meta.total})
              </span>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 max-w-2xl">
              <form
                onSubmit={handleSearchSubmit}
                className="relative flex-1 min-w-52"
              >
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search templates..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-8 h-9 text-sm bg-card"
                />
              </form>

              <Select
                value={initialStatus || 'ALL'}
                onValueChange={val =>
                  updateFilters({
                    status: val === 'ALL' ? undefined : val,
                    page: '1',
                  })
                }
              >
                <SelectTrigger className="w-35 h-9 bg-card">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="ARCHIVED">Archived</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={initialType || 'ALL'}
                onValueChange={val =>
                  updateFilters({
                    type: val === 'ALL' ? undefined : val,
                    page: '1',
                  })
                }
              >
                <SelectTrigger className="w-32.5 h-9 bg-card">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="HTML">HTML</SelectItem>
                  <SelectItem value="BUILDER">Visual</SelectItem>
                </SelectContent>
              </Select>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
            </div>

            <div className="flex items-center justify-end">
              <div
                role="group"
                aria-label="Template view mode"
                className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5"
              >
                <Button
                  type="button"
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-7 px-2.5 text-xs gap-1.5"
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Grid</span>
                </Button>
                <Button
                  type="button"
                  variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-7 px-2.5 text-xs gap-1.5"
                  onClick={() => setViewMode('table')}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>Table</span>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Content View: Grid vs Table */}
        {templates.length === 0 ? (
          <div className="rounded-xl border border-border bg-card">
            <EmptyState
              icon={LayoutTemplate}
              title={
                hasFilters ? 'No matching templates' : 'No saved templates yet'
              }
              description={
                hasFilters
                  ? 'No templates match your current search or filter criteria.'
                  : 'Create a blank template or customize a layout from the template gallery.'
              }
              actionText={hasFilters ? 'Clear filters' : 'New Template'}
              actionIcon={
                hasFilters ? undefined : <Plus className="h-3.5 w-3.5" />
              }
              onAction={
                hasFilters
                  ? handleResetFilters
                  : () => {
                      setSelectedTemplate(null);
                      setDialogOpen(true);
                    }
              }
              secondaryAction={
                hasFilters ? undefined : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleOpenGallery(null)}
                  >
                    Browse gallery
                  </Button>
                )
              }
            />
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {templates.map(tpl => {
              const quality = tpl.content
                ? analyzeEmailQuality({
                    subject: tpl.subject,
                    previewText: tpl.previewText,
                    htmlContent: tpl.content,
                  })
                : null;
              const editorHref = getEditorHref(tpl);

              return (
                <article
                  key={tpl.id}
                  className="group rounded-xl border border-border bg-card overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`Preview ${tpl.name}`}
                    onClick={() => handleOpenPreview(tpl)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenPreview(tpl);
                      }
                    }}
                    className="relative cursor-pointer focus-visible:outline-none"
                  >
                    <EmailThumbnailFrame
                      html={tpl.content}
                      title={tpl.name}
                      heightClassName="h-[268px]"
                    />
                    <div className="pointer-events-none absolute right-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card/95 text-foreground border border-border text-xs font-medium shadow-xs">
                        <Eye className="h-3 w-3" />
                        Preview
                      </span>
                    </div>
                  </div>

                  <div className="px-4 py-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <StatusBadge status={tpl.status} />
                        <span className="text-xs text-muted-foreground truncate tabular-nums">
                          {tpl.type === 'BUILDER' ? 'Visual' : 'HTML'}
                          {quality ? ` · Grade ${quality.grade}` : ''}
                        </span>
                      </div>
                      <TemplateActionsMenu
                        template={tpl}
                        duplicatingId={duplicatingId}
                        onOpenPreview={handleOpenPreview}
                        onOpenTest={setTestTarget}
                        onEditSettings={target => {
                          setSelectedTemplate(target);
                          setDialogOpen(true);
                        }}
                        onDuplicate={handleDuplicate}
                        onArchive={setArchiveTarget}
                        onDelete={setDeleteTarget}
                      />
                    </div>

                    <div className="space-y-1 min-w-0">
                      <Link
                        href={editorHref}
                        className="block text-[15px] font-semibold leading-snug text-foreground hover:text-primary transition-colors truncate"
                      >
                        {tpl.name}
                      </Link>
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {tpl.subject || 'No subject line'}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-border/60 flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground tabular-nums truncate">
                        {formatShortDate(tpl.updatedAt)}
                      </span>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleOpenPreview(tpl)}
                          title="Quick preview"
                          aria-label={`Preview ${tpl.name}`}
                        >
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => setTestTarget(tpl)}
                          title="Send test email"
                          aria-label={`Send test email for ${tpl.name}`}
                        >
                          <Send className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                          asChild
                          variant="outline"
                          size="xs"
                          className="h-7 px-3 text-xs font-medium ml-0.5"
                        >
                          <Link href={editorHref}>Edit</Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-16 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {templates.map(tpl => (
                  <TableRow key={tpl.id}>
                    <TableCell>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <Link
                          href={getEditorHref(tpl)}
                          className="font-medium text-sm text-foreground hover:text-primary transition-colors truncate"
                        >
                          {tpl.name}
                        </Link>
                        {tpl.previewText && (
                          <span className="text-xs text-muted-foreground line-clamp-1">
                            {tpl.previewText}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {tpl.type === 'HTML' ? (
                          <FileText className="h-3.5 w-3.5 text-primary" />
                        ) : (
                          <LayoutTemplate className="h-3.5 w-3.5 text-primary" />
                        )}
                        <span className="font-medium text-foreground">
                          {tpl.type === 'BUILDER' ? 'Visual' : 'HTML'}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={tpl.status} />
                    </TableCell>

                    <TableCell className="text-xs text-muted-foreground max-w-56">
                      <span className="truncate block">
                        {tpl.subject || '—'}
                      </span>
                    </TableCell>

                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatShortDate(tpl.updatedAt)}
                    </TableCell>

                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatShortDate(tpl.createdAt)}
                    </TableCell>

                    <TableCell className="text-right">
                      <TemplateActionsMenu
                        template={tpl}
                        duplicatingId={duplicatingId}
                        onOpenPreview={handleOpenPreview}
                        onOpenTest={setTestTarget}
                        onEditSettings={target => {
                          setSelectedTemplate(target);
                          setDialogOpen(true);
                        }}
                        onDuplicate={handleDuplicate}
                        onArchive={setArchiveTarget}
                        onDelete={setDeleteTarget}
                        buttonSize="md"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between px-1 pt-1">
          <span className="text-xs text-muted-foreground tabular-nums">
            Showing {(meta.page - 1) * meta.limit + 1} to{' '}
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}{' '}
            templates
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs px-2.5"
              disabled={meta.page <= 1}
              onClick={() => updateFilters({ page: String(meta.page - 1) })}
            >
              Previous
            </Button>
            <span className="text-xs px-2 font-medium tabular-nums">
              Page {meta.page} of {meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs px-2.5"
              disabled={meta.page >= meta.totalPages}
              onClick={() => updateFilters({ page: String(meta.page + 1) })}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Create / Edit Dialog */}
      <TemplateDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        template={selectedTemplate}
        onBrowseGallery={() => handleOpenGallery(null)}
        onSuccess={() => router.refresh()}
      />

      {/* Pre-Built Template Gallery */}
      <TemplateGalleryDialog
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        initialPresetId={galleryPresetId}
      />

      {/* Quick Preview Modal */}
      {previewTarget && (
        <TemplatePreviewDialog
          template={previewTarget}
          open={!!previewTarget}
          onOpenChange={open => !open && setPreviewTarget(null)}
        />
      )}

      {/* Test Send Modal */}
      <TestEmailDialog
        open={!!testTarget}
        onOpenChange={open => !open && setTestTarget(null)}
        title={testTarget ? `Send Test: ${testTarget.name}` : 'Send Test Email'}
        onSendTest={async email => {
          if (!testTarget) {
            return { success: false, error: 'No template selected.' };
          }
          const res = await sendTemplateTestEmail(testTarget.id, { email });
          if (res.success && res.data) {
            return {
              success: true,
              message: `Sent to ${res.data.recipient} from ${res.data.sender}.`,
            };
          }
          return { success: false, error: res.error };
        }}
      />

      {/* Archive Confirmation */}
      <AlertDialog
        open={!!archiveTarget}
        onOpenChange={open => !open && setArchiveTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to archive &ldquo;{archiveTarget?.name}
              &rdquo;? Archived templates cannot be used in campaigns. You can
              restore it later by setting the status back to Active.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isArchiving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleArchiveConfirm}
              disabled={isArchiving}
            >
              {isArchiving ? 'Archiving...' : 'Archive'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={open => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.name}
              &rdquo;? This action cannot be undone. Existing campaigns using
              this template will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
