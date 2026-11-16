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
  Sparkles,
  LayoutGrid,
  List,
  Send,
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
import { StatusBadge } from '@/components/ui/StatusBadge';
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
    limit: 10,
    totalPages: 1,
  };

  const updateFilters = (newParams: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    router.push(`/templates?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ search: search.trim() || undefined, page: '1' });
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
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 max-w-2xl">
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex-1 min-w-50"
          >
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search templates by name or subject..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-9 text-sm"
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
            <SelectTrigger className="w-[140px] h-9">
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
            <SelectTrigger className="w-[130px] h-9">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Types</SelectItem>
              <SelectItem value="HTML">HTML</SelectItem>
              <SelectItem value="BUILDER">Builder</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <div className="flex items-center rounded-md border bg-muted/40 p-0.5">
            <Button
              type="button"
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2.5 text-xs gap-1"
              onClick={() => setViewMode('grid')}
              title="Visual Grid View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Grid</span>
            </Button>
            <Button
              type="button"
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2.5 text-xs gap-1"
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Table</span>
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setGalleryOpen(true)}
            className="gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>Pre-Built Gallery</span>
          </Button>

          <Button
            onClick={() => {
              setSelectedTemplate(null);
              setDialogOpen(true);
            }}
            size="sm"
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Create Template</span>
          </Button>
        </div>
      </div>

      {/* Content View: Grid vs Table */}
      {viewMode === 'grid' ? (
        templates.length === 0 ? (
          <div className="rounded-lg border bg-card p-12 flex flex-col items-center justify-center gap-2 text-muted-foreground text-center">
            <LayoutTemplate className="h-10 w-10 stroke-[1.5] opacity-40" />
            <p className="text-base font-medium">No templates found</p>
            <p className="text-sm max-w-xs">
              {initialSearch || initialStatus || initialType
                ? 'Try adjusting your filters.'
                : 'Start from a pre-built modern design or create your own template.'}
            </p>
            {!initialSearch && !initialStatus && !initialType && (
              <div className="flex items-center gap-2 mt-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setGalleryOpen(true)}
                  className="text-sm gap-1.5"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Browse Pre-Built Gallery
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedTemplate(null);
                    setDialogOpen(true);
                  }}
                  className="text-sm gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Blank
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {templates.map(tpl => {
              const quality = tpl.content
                ? analyzeEmailQuality({
                    subject: tpl.subject,
                    previewText: tpl.previewText,
                    htmlContent: tpl.content,
                  })
                : null;
              const studioHref =
                tpl.type === 'BUILDER'
                  ? `/templates/${tpl.id}/builder`
                  : `/templates/${tpl.id}`;

              return (
                <div
                  key={tpl.id}
                  className="group rounded-xl border bg-card shadow-xs hover:shadow-md hover:border-primary/35 transition-all overflow-hidden flex flex-col"
                >
                  <div
                    className="relative cursor-pointer"
                    onClick={() => handleOpenPreview(tpl)}
                  >
                    <EmailThumbnailFrame
                      html={tpl.content}
                      title={tpl.name}
                      heightClassName="h-[190px]"
                    />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="inline-flex rounded-full bg-background/95 shadow-xs">
                        <StatusBadge status={tpl.status} />
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-white/95 text-slate-800 border border-border shadow-xs">
                        {tpl.type}
                      </span>
                    </div>
                    {quality && (
                      <div className="absolute top-2.5 right-2.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold shadow-xs tabular-nums ${
                            quality.grade === 'A'
                              ? 'bg-emerald-600 text-white'
                              : quality.grade === 'B'
                                ? 'bg-blue-600 text-white'
                                : 'bg-amber-600 text-white'
                          }`}
                        >
                          Grade {quality.grade} · {quality.htmlSizeKb}KB
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-slate-900 text-xs font-semibold shadow">
                        <Eye className="h-3.5 w-3.5" />
                        Quick Preview
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={studioHref}
                          className="text-sm font-semibold text-foreground hover:text-primary transition-colors line-clamp-1"
                        >
                          {tpl.name}
                        </Link>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 shrink-0"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem asChild>
                              <Link
                                href={`/templates/${tpl.id}/builder`}
                                className="flex items-center gap-2 cursor-pointer font-medium text-primary"
                              >
                                <Sparkles className="h-3.5 w-3.5 text-primary" />
                                <span>Visual Studio</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link
                                href={`/templates/${tpl.id}`}
                                className="flex items-center gap-2 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                                <span>Details &amp; HTML</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setTestTarget(tpl)}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Send className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>Send Test Email</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedTemplate(tpl);
                                setDialogOpen(true);
                              }}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>Edit Settings</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDuplicate(tpl)}
                              disabled={duplicatingId === tpl.id}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>
                                {duplicatingId === tpl.id
                                  ? 'Duplicating...'
                                  : 'Duplicate'}
                              </span>
                            </DropdownMenuItem>
                            {tpl.status !== 'ARCHIVED' && (
                              <DropdownMenuItem
                                onClick={() => setArchiveTarget(tpl)}
                                className="flex items-center gap-2 cursor-pointer"
                              >
                                <Archive className="h-3.5 w-3.5 text-muted-foreground" />
                                <span>Archive</span>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeleteTarget(tpl)}
                              className="flex items-center gap-2 text-destructive-text focus:text-destructive-text cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      <p className="text-xs text-muted-foreground truncate">
                        Subject: {tpl.subject}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        Updated{' '}
                        {new Date(tpl.updatedAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        asChild
                        size="sm"
                        className="flex-1 h-8 text-xs gap-1.5"
                      >
                        <Link href={`/templates/${tpl.id}/builder`}>
                          <Sparkles className="h-3.5 w-3.5" />
                          Edit in Studio
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs"
                        onClick={() => handleOpenPreview(tpl)}
                        title="Preview Email"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs"
                        onClick={() => setTestTarget(tpl)}
                        title="Send Test Email"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="rounded-lg border bg-card shadow-xs overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-semibold text-sm">Name</TableHead>
                <TableHead className="font-semibold text-sm">Type</TableHead>
                <TableHead className="font-semibold text-sm">Status</TableHead>
                <TableHead className="font-semibold text-sm">Subject</TableHead>
                <TableHead className="font-semibold text-sm">Updated</TableHead>
                <TableHead className="font-semibold text-sm">Created</TableHead>
                <TableHead className="w-17.5 text-right font-semibold text-sm">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {templates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-52 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <LayoutTemplate className="h-10 w-10 stroke-[1.5] opacity-40" />
                      <p className="text-base font-medium">
                        No templates found
                      </p>
                      <p className="text-sm max-w-xs">
                        {initialSearch || initialStatus || initialType
                          ? 'Try adjusting your filters.'
                          : 'Create your first email template to get started.'}
                      </p>
                      {!initialSearch && !initialStatus && !initialType && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2 text-sm gap-1.5"
                          onClick={() => {
                            setSelectedTemplate(null);
                            setDialogOpen(true);
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Create Template
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                templates.map(tpl => (
                  <TableRow
                    key={tpl.id}
                    className="hover:bg-muted/40 transition-colors"
                  >
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <Link
                          href={`/templates/${tpl.id}`}
                          className="font-medium text-foreground hover:text-primary transition-colors text-base"
                        >
                          {tpl.name}
                        </Link>
                        {tpl.previewText && (
                          <span className="text-sm text-muted-foreground line-clamp-1">
                            {tpl.previewText}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        {tpl.type === 'HTML' ? (
                          <FileText className="h-3.5 w-3.5 text-primary" />
                        ) : (
                          <LayoutTemplate className="h-3.5 w-3.5 text-primary" />
                        )}
                        <span className="font-medium text-foreground">
                          {tpl.type}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={tpl.status} />
                    </TableCell>

                    <TableCell className="text-sm text-muted-foreground max-w-50">
                      <span className="truncate block">{tpl.subject}</span>
                    </TableCell>

                    <TableCell className="text-sm text-muted-foreground tabular-nums">
                      {new Date(tpl.updatedAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </TableCell>

                    <TableCell className="text-sm text-muted-foreground tabular-nums">
                      {new Date(tpl.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </TableCell>

                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Open menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem asChild>
                            <Link
                              href={`/templates/${tpl.id}/builder`}
                              className="flex items-center gap-2 cursor-pointer font-medium text-primary"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-primary" />
                              <span>Email Builder</span>
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleOpenPreview(tpl)}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Quick Preview</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setTestTarget(tpl)}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <Send className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Send Test Email</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              href={`/templates/${tpl.id}`}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>View Details</span>
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedTemplate(tpl);
                              setDialogOpen(true);
                            }}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Edit</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDuplicate(tpl)}
                            disabled={duplicatingId === tpl.id}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>
                              {duplicatingId === tpl.id
                                ? 'Duplicating...'
                                : 'Duplicate'}
                            </span>
                          </DropdownMenuItem>
                          {tpl.status !== 'ARCHIVED' && (
                            <DropdownMenuItem
                              onClick={() => setArchiveTarget(tpl)}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Archive className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>Archive</span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setDeleteTarget(tpl)}
                            className="flex items-center gap-2 text-destructive focus:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between px-2 pt-2">
          <span className="text-sm text-muted-foreground">
            Showing {(meta.page - 1) * meta.limit + 1} to{' '}
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}{' '}
            templates
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-sm px-2.5"
              disabled={meta.page <= 1}
              onClick={() => updateFilters({ page: String(meta.page - 1) })}
            >
              Previous
            </Button>
            <span className="text-sm px-2 font-medium">
              Page {meta.page} of {meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-sm px-2.5"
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
        onBrowseGallery={() => setGalleryOpen(true)}
        onSuccess={() => router.refresh()}
      />

      {/* Pre-Built Template Gallery */}
      <TemplateGalleryDialog open={galleryOpen} onOpenChange={setGalleryOpen} />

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
