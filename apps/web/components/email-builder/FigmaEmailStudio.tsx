'use client';

import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import Link from 'next/link';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import {
  ArrowLeft,
  Save,
  Loader2,
  Undo2,
  Redo2,
  Monitor,
  Tablet,
  Smartphone,
  Moon,
  Sun,
  Eye,
  FileCode,
  FileText,
  PenTool,
  Send,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Plus,
} from 'lucide-react';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Badge } from '@repo/ui/components/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@repo/ui/components/select';
import { toast } from '@repo/ui/hooks/use-toast';
import {
  type BuilderContent,
  type BuilderSection,
  type BuilderSettings,
  type CompiledTemplatePreset,
  type SectionType,
  createDefaultSection,
  getDefaultStarterBuilderContent,
  generateEmailHtml,
  generatePlainTextFromBuilder,
  analyzeEmailQuality,
  resolveBuilderFontStack,
} from '@repo/validation';
import { CanvasBlockRenderer } from './CanvasBlockRenderer';
import { LeftStudioSidebar } from './LeftStudioSidebar';
import { BlockInspectorPanel } from './BlockInspectorPanel';
import { TestEmailDialog } from './TestEmailDialog';
import { EMAIL_SECTION_CATALOG, getSectionLabel } from './constants';

interface FigmaEmailStudioProps {
  title: string;
  backHref: string;
  backLabel: string;
  statusBadge?: { label: string; className?: string };
  disabled?: boolean;
  disabledReason?: string;
  initialBuilderContent?: BuilderContent | null;
  initialSubject?: string;
  initialPreviewText?: string | null;
  showEnvelopeFields?: boolean;
  saveBeforeTest?: boolean;
  onSave: (payload: {
    builderContent: BuilderContent;
    subject: string;
    previewText: string | null;
    htmlContent: string;
    textContent: string;
  }) => Promise<{ success: boolean; error?: string }>;
  onSendTest?: (payload: {
    email: string;
    subject: string;
    previewText: string | null;
    htmlContent: string;
  }) => Promise<{ success: boolean; error?: string; message?: string }>;
}

interface StudioSnapshot {
  sections: BuilderSection[];
  settings: BuilderSettings;
  subject: string;
  previewText: string;
}

const DEFAULT_SETTINGS: BuilderSettings = {
  backgroundColor: '#f1f5f9',
  contentBackgroundColor: '#ffffff',
  contentWidth: 600,
  fontFamily: 'modern',
  accentColor: '#2563eb',
  borderRadius: 12,
  borderColor: '#e2e8f0',
};

export function FigmaEmailStudio({
  title,
  backHref,
  backLabel,
  statusBadge,
  disabled = false,
  disabledReason,
  initialBuilderContent,
  initialSubject = '',
  initialPreviewText = '',
  showEnvelopeFields = true,
  saveBeforeTest = false,
  onSave,
  onSendTest,
}: FigmaEmailStudioProps) {
  const resolvedInitial = useMemo<BuilderContent>(() => {
    if (
      initialBuilderContent &&
      Array.isArray(initialBuilderContent.sections) &&
      initialBuilderContent.sections.length > 0
    ) {
      return initialBuilderContent;
    }
    return getDefaultStarterBuilderContent();
  }, [initialBuilderContent]);

  const initialSnapshot = useMemo<StudioSnapshot>(
    () => ({
      sections: resolvedInitial.sections,
      settings: { ...DEFAULT_SETTINGS, ...(resolvedInitial.settings || {}) },
      subject: initialSubject,
      previewText: initialPreviewText || '',
    }),
    [resolvedInitial, initialSubject, initialPreviewText],
  );

  // Core editable document state
  const [sections, setSections] = useState<BuilderSection[]>(
    initialSnapshot.sections,
  );
  const [settings, setSettings] = useState<BuilderSettings>(
    initialSnapshot.settings,
  );
  const [subject, setSubject] = useState<string>(initialSnapshot.subject);
  const [previewText, setPreviewText] = useState<string>(
    initialSnapshot.previewText,
  );

  // Undo / Redo stacks
  const [past, setPast] = useState<StudioSnapshot[]>([]);
  const [future, setFuture] = useState<StudioSnapshot[]>([]);
  const [savedBaselineJson, setSavedBaselineJson] = useState<string>(() =>
    JSON.stringify(initialSnapshot),
  );

  // Selection & Inspector UI state
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    initialSnapshot.sections[0]?.id || null,
  );
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<
    'design' | 'canvas' | 'audit'
  >('design');
  const [viewMode, setViewMode] = useState<
    'studio' | 'preview' | 'html' | 'text'
  >('studio');
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'tablet' | 'mobile'>(
    'desktop',
  );
  const [zoomPercent, setZoomPercent] = useState<75 | 100 | 115>(100);
  const [darkPreview, setDarkPreview] = useState(false);

  // Actions state
  const [isSaving, setIsSaving] = useState(false);
  const [hasCopiedCode, setHasCopiedCode] = useState(false);
  const [testDialogOpen, setTestDialogOpen] = useState(false);

  // DnD state
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [activeLibraryType, setActiveLibraryType] =
    useState<SectionType | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Helper to commit history snapshot before mutation
  const snapshotRef = useRef<StudioSnapshot>({
    sections,
    settings,
    subject,
    previewText,
  });
  snapshotRef.current = { sections, settings, subject, previewText };

  const pushHistory = useCallback(() => {
    const snap = JSON.parse(
      JSON.stringify(snapshotRef.current),
    ) as StudioSnapshot;
    setPast(prev => [...prev.slice(-49), snap]);
    setFuture([]);
  }, []);

  const handleUndo = useCallback(() => {
    if (disabled) return;
    setPast(prev => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      if (!previous) return prev;
      const currentSnap = JSON.parse(
        JSON.stringify(snapshotRef.current),
      ) as StudioSnapshot;
      setFuture(f => [currentSnap, ...f.slice(0, 49)]);
      setSections(previous.sections);
      setSettings(previous.settings);
      setSubject(previous.subject);
      setPreviewText(previous.previewText);
      return prev.slice(0, -1);
    });
  }, [disabled]);

  const handleRedo = useCallback(() => {
    if (disabled) return;
    setFuture(prev => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      if (!next) return prev;
      const currentSnap = JSON.parse(
        JSON.stringify(snapshotRef.current),
      ) as StudioSnapshot;
      setPast(p => [...p.slice(-49), currentSnap]);
      setSections(next.sections);
      setSettings(next.settings);
      setSubject(next.subject);
      setPreviewText(next.previewText);
      return prev.slice(1);
    });
  }, [disabled]);

  const currentDocJson = useMemo(
    () => JSON.stringify({ sections, settings, subject, previewText }),
    [sections, settings, subject, previewText],
  );
  const isDirty = currentDocJson !== savedBaselineJson;

  const selectedSection = useMemo(
    () => sections.find(s => s.id === selectedSectionId) || null,
    [sections, selectedSectionId],
  );

  // Compiled outputs & deliverability report
  const compiledBuilder = useMemo<BuilderContent>(
    () => ({
      version: 1,
      sections,
      settings,
    }),
    [sections, settings],
  );

  const generatedHtml = useMemo(
    () =>
      generateEmailHtml(compiledBuilder, {
        previewText: previewText || undefined,
      }),
    [compiledBuilder, previewText],
  );

  const generatedText = useMemo(
    () => generatePlainTextFromBuilder(compiledBuilder),
    [compiledBuilder],
  );

  const qualityReport = useMemo(
    () =>
      analyzeEmailQuality({
        subject,
        previewText,
        htmlContent: generatedHtml,
        textContent: generatedText,
        builderContent: compiledBuilder,
      }),
    [subject, previewText, generatedHtml, generatedText, compiledBuilder],
  );

  // Mutation handlers
  const handleAddSection = useCallback(
    (type: SectionType, insertIndex?: number) => {
      if (disabled) return;
      pushHistory();
      const created = createDefaultSection(type);
      setSections(prev => {
        if (
          insertIndex !== undefined &&
          insertIndex >= 0 &&
          insertIndex <= prev.length
        ) {
          const copy = [...prev];
          copy.splice(insertIndex, 0, created);
          return copy;
        }
        return [...prev, created];
      });
      setSelectedSectionId(created.id);
      setFocusedField(null);
      setInspectorTab('design');
      toast.success(`Added ${getSectionLabel(type)}.`);
    },
    [disabled, pushHistory],
  );

  const handleUpdateSection = useCallback(
    (updated: BuilderSection) => {
      if (disabled) return;
      setSections(prev =>
        prev.map(sec => (sec.id === updated.id ? updated : sec)),
      );
    },
    [disabled],
  );

  const handleUpdateSettings = useCallback(
    (next: BuilderSettings) => {
      if (disabled) return;
      setSettings(next);
    },
    [disabled],
  );

  const handleDeleteSection = useCallback(
    (id: string) => {
      if (disabled) return;
      pushHistory();
      setSections(prev => {
        const idx = prev.findIndex(s => s.id === id);
        const filtered = prev.filter(s => s.id !== id);
        if (selectedSectionId === id) {
          const fallback = filtered[Math.max(0, idx - 1)]?.id || null;
          setSelectedSectionId(fallback);
        }
        return filtered;
      });
      setFocusedField(null);
    },
    [disabled, pushHistory, selectedSectionId],
  );

  const handleDuplicateSection = useCallback(
    (id: string) => {
      if (disabled) return;
      const idx = sections.findIndex(s => s.id === id);
      const target = sections[idx];
      if (!target) return;
      pushHistory();
      const clone: BuilderSection = {
        ...JSON.parse(JSON.stringify(target)),
        id: `sec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      };
      const next = [...sections];
      next.splice(idx + 1, 0, clone);
      setSections(next);
      setSelectedSectionId(clone.id);
      setInspectorTab('design');
    },
    [disabled, pushHistory, sections],
  );

  const handleMoveSection = useCallback(
    (id: string, direction: 'up' | 'down') => {
      if (disabled) return;
      const idx = sections.findIndex(s => s.id === id);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sections.length) return;
      pushHistory();
      setSections(prev => arrayMove(prev, idx, targetIdx));
    },
    [disabled, pushHistory, sections],
  );

  const handleApplyPreset = useCallback(
    (preset: CompiledTemplatePreset) => {
      if (disabled) return;
      pushHistory();
      const freshSections = preset.builderContent.sections.map((s, idx) => ({
        ...JSON.parse(JSON.stringify(s)),
        id: `sec_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
      })) as BuilderSection[];
      setSections(freshSections);
      setSettings({
        ...DEFAULT_SETTINGS,
        ...preset.builderContent.settings,
      });
      if (showEnvelopeFields) {
        if (!subject.trim()) setSubject(preset.subject);
        if (!previewText.trim()) setPreviewText(preset.previewText);
      }
      setSelectedSectionId(freshSections[0]?.id || null);
      setFocusedField(null);
      setViewMode('studio');
      toast.success(`Applied "${preset.name}". Use Undo anytime to revert.`);
    },
    [disabled, pushHistory, showEnvelopeFields, subject, previewText],
  );

  const handleSave = useCallback(async (): Promise<boolean> => {
    if (disabled || isSaving) return false;
    if (showEnvelopeFields && !subject.trim()) {
      toast.error('Subject line is required before saving.');
      setInspectorTab('canvas');
      return false;
    }

    setIsSaving(true);
    try {
      const res = await onSave({
        builderContent: compiledBuilder,
        subject: subject.trim() || title,
        previewText: previewText.trim() || null,
        htmlContent: generatedHtml,
        textContent: generatedText,
      });
      if (res.success) {
        setSavedBaselineJson(currentDocJson);
        toast.success('Saved changes to email template.');
        return true;
      }
      toast.error(res.error || 'Failed to save changes.');
      return false;
    } catch {
      toast.error('Unexpected error while saving.');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [
    disabled,
    isSaving,
    showEnvelopeFields,
    subject,
    title,
    onSave,
    compiledBuilder,
    previewText,
    generatedHtml,
    generatedText,
    currentDocJson,
  ]);

  const handleResetUnsaved = () => {
    pushHistory();
    setSections(initialSnapshot.sections);
    setSettings(initialSnapshot.settings);
    setSubject(initialSnapshot.subject);
    setPreviewText(initialSnapshot.previewText);
    setSelectedSectionId(initialSnapshot.sections[0]?.id || null);
    toast.success('Reverted to last saved version.');
  };

  // Global Figma-style keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      const target = e.target as HTMLElement | null;
      const isTypingTarget =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isMod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave();
        return;
      }

      if (isMod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isTypingTarget) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }

      if (
        (isMod && e.shiftKey && e.key.toLowerCase() === 'z') ||
        (isMod && e.key.toLowerCase() === 'y')
      ) {
        if (!isTypingTarget) {
          e.preventDefault();
          handleRedo();
        }
        return;
      }

      if (
        isMod &&
        e.key.toLowerCase() === 'd' &&
        selectedSectionId &&
        !isTypingTarget
      ) {
        e.preventDefault();
        handleDuplicateSection(selectedSectionId);
        return;
      }

      if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedSectionId &&
        !isTypingTarget &&
        viewMode === 'studio'
      ) {
        e.preventDefault();
        handleDeleteSection(selectedSectionId);
        return;
      }

      if (e.key === 'Escape' && !isTypingTarget) {
        setFocusedField(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleSave,
    handleUndo,
    handleRedo,
    handleDuplicateSection,
    handleDeleteSection,
    selectedSectionId,
    viewMode,
  ]);

  // Drag & Drop handlers
  const handleDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    setActiveDragId(id);
    if (id.startsWith('lib-')) {
      setActiveLibraryType(id.replace('lib-', '') as SectionType);
    } else {
      setActiveLibraryType(null);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    setActiveLibraryType(null);
    if (!over || disabled) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    if (activeId.startsWith('lib-')) {
      const type = activeId.replace('lib-', '') as SectionType;
      const overIdx = sections.findIndex(s => s.id === overId);
      handleAddSection(type, overIdx >= 0 ? overIdx + 1 : undefined);
      return;
    }

    if (activeId !== overId) {
      const oldIdx = sections.findIndex(s => s.id === activeId);
      const newIdx = sections.findIndex(s => s.id === overId);
      if (oldIdx !== -1 && newIdx !== -1) {
        pushHistory();
        setSections(prev => arrayMove(prev, oldIdx, newIdx));
      }
    }
  };

  const targetCanvasWidth =
    deviceMode === 'mobile'
      ? 375
      : deviceMode === 'tablet'
        ? 480
        : settings.contentWidth || 600;

  return (
    <div className="flex flex-col h-[calc(100vh-4.5rem)] w-full border rounded-xl overflow-hidden bg-background shadow-sm">
      {/* ===================================================================== */}
      {/* TOP STUDIO TOOLBAR                                                    */}
      {/* ===================================================================== */}
      <header className="h-14 border-b bg-card px-3.5 flex items-center justify-between gap-2 shrink-0">
        {/* Left: Navigation, Title & History */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{backLabel}</span>
          </Link>

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[15px] font-bold truncate max-w-45 sm:max-w-60">
              {title}
            </span>
            {statusBadge && (
              <Badge
                variant="outline"
                className={`text-xs uppercase shrink-0 ${statusBadge.className || ''}`}
              >
                {statusBadge.label}
              </Badge>
            )}
            {isDirty && !disabled && (
              <span
                className="h-2 w-2 rounded-full bg-warning shrink-0"
                title="Unsaved changes"
              />
            )}
          </div>

          <div className="hidden md:flex items-center gap-0.5 border-l pl-2 ml-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={disabled || past.length === 0}
              onClick={handleUndo}
              className="h-7 w-7"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={disabled || future.length === 0}
              onClick={handleRedo}
              className="h-7 w-7"
              title="Redo (Ctrl+Shift+Z)"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Center: View Modes + Viewport Width + Zoom + Dark Preview */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-lg border bg-muted/50 p-0.5">
            {[
              { id: 'studio', label: 'Canvas', icon: PenTool },
              { id: 'preview', label: 'Preview', icon: Eye },
              { id: 'html', label: 'HTML', icon: FileCode },
              { id: 'text', label: 'Text', icon: FileText },
            ].map(mode => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() =>
                    setViewMode(
                      mode.id as 'studio' | 'preview' | 'html' | 'text',
                    )
                  }
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-medium transition-all ${
                    viewMode === mode.id
                      ? 'bg-background text-foreground shadow-2xs font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">{mode.label}</span>
                </button>
              );
            })}
          </div>

          {(viewMode === 'studio' || viewMode === 'preview') && (
            <div className="hidden sm:flex items-center gap-0.5 rounded-lg border bg-muted/50 p-0.5">
              <button
                type="button"
                onClick={() => setDeviceMode('desktop')}
                className={`p-1.5 rounded-md transition-colors ${
                  deviceMode === 'desktop'
                    ? 'bg-background shadow-2xs text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Desktop viewport"
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeviceMode('tablet')}
                className={`p-1.5 rounded-md transition-colors ${
                  deviceMode === 'tablet'
                    ? 'bg-background shadow-2xs text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Tablet viewport (480px)"
              >
                <Tablet className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeviceMode('mobile')}
                className={`p-1.5 rounded-md transition-colors ${
                  deviceMode === 'mobile'
                    ? 'bg-background shadow-2xs text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Mobile viewport (375px)"
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {viewMode === 'studio' && (
            <Select
              value={String(zoomPercent)}
              onValueChange={val =>
                setZoomPercent(Number(val) as 75 | 100 | 115)
              }
            >
              <SelectTrigger
                className="hidden xl:flex h-8 w-21 px-2.5 text-sm font-mono tabular-nums"
                aria-label="Canvas Zoom"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="75">75%</SelectItem>
                <SelectItem value="100">100%</SelectItem>
                <SelectItem value="115">115%</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Button
            type="button"
            variant={darkPreview ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => setDarkPreview(d => !d)}
            className="h-7 w-7"
            title="Toggle Dark Mode Inbox Simulation"
          >
            {darkPreview ? (
              <Sun className="h-3.5 w-3.5 text-warning-text" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>

        {/* Right: Quality Score + Test Send + Save */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setInspectorTab('audit')}
            className={`hidden md:inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-sm font-semibold tabular-nums ${
              qualityReport.grade === 'A'
                ? 'border-success/25 bg-success-subtle text-success-text'
                : qualityReport.grade === 'B'
                  ? 'border-info/25 bg-info-subtle text-info-text'
                  : 'border-warning/25 bg-warning-subtle text-warning-text'
            }`}
            title="View Deliverability Audit"
          >
            <span>Score {qualityReport.score}</span>
          </button>

          {onSendTest && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTestDialogOpen(true)}
              className="h-9 text-sm gap-1.5"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Test Send</span>
            </Button>
          )}

          {isDirty && !disabled && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetUnsaved}
              className="h-9 text-sm px-2.5 text-muted-foreground"
              title="Discard unsaved changes"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            disabled={disabled || isSaving || !isDirty}
            onClick={() => void handleSave()}
            className="h-9 px-3.5 text-sm font-semibold gap-1.5"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>{isDirty ? 'Save Changes' : 'Saved'}</span>
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Optional Warning / Lock Bar */}
      {disabled && disabledReason && (
        <div className="bg-warning-subtle border-b border-warning/25 px-4 py-2 text-sm font-medium text-warning-text">
          {disabledReason}
        </div>
      )}

      {/* Quick Inline Envelope Bar */}
      {showEnvelopeFields && viewMode === 'studio' && (
        <div className="border-b bg-muted/20 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-3 text-sm shrink-0">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="font-semibold text-muted-foreground shrink-0">
              Subject:
            </span>
            <Input
              value={subject}
              onChange={e => setSubject(e.target.value)}
              disabled={disabled}
              placeholder="Write a compelling subject line..."
              className="h-8.5 text-sm bg-background"
            />
          </div>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="font-semibold text-muted-foreground shrink-0">
              Preview:
            </span>
            <Input
              value={previewText}
              onChange={e => setPreviewText(e.target.value)}
              disabled={disabled}
              placeholder="Optional inbox preview snippet..."
              className="h-8.5 text-sm bg-background"
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MAIN 3-PANE FIGMA WORKSPACE                                           */}
      {/* ===================================================================== */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 flex overflow-hidden">
          {/* Left Panel: Blocks / Layers / Presets */}
          {viewMode === 'studio' && (
            <LeftStudioSidebar
              sections={sections}
              selectedSectionId={selectedSectionId}
              disabled={disabled}
              onAddSection={type => handleAddSection(type)}
              onSelectSection={id => {
                setSelectedSectionId(id);
                setFocusedField(null);
                setInspectorTab('design');
              }}
              onDeleteSection={handleDeleteSection}
              onDuplicateSection={handleDuplicateSection}
              onMoveSection={handleMoveSection}
              onApplyPreset={handleApplyPreset}
            />
          )}

          {/* Center Viewport */}
          <main
            onClick={() => {
              if (viewMode === 'studio') {
                setFocusedField(null);
              }
            }}
            style={
              viewMode === 'studio'
                ? {
                    backgroundColor: darkPreview ? '#09090b' : '#eef2f6',
                    backgroundImage: darkPreview
                      ? 'radial-gradient(#27272a 1px, transparent 1px)'
                      : 'radial-gradient(#cbd5e1 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                  }
                : undefined
            }
            className="flex-1 overflow-auto relative flex flex-col items-center"
          >
            {viewMode === 'studio' && (
              <StudioCanvasDropZone
                sections={sections}
                settings={settings}
                widthPx={targetCanvasWidth}
                zoomPercent={zoomPercent}
                darkPreview={darkPreview}
                selectedSectionId={selectedSectionId}
                focusedField={focusedField}
                disabled={disabled}
                onSelect={(id, field) => {
                  setSelectedSectionId(id);
                  setFocusedField(field || null);
                  setInspectorTab('design');
                }}
                onUpdate={handleUpdateSection}
                onDelete={handleDeleteSection}
                onDuplicate={handleDuplicateSection}
                onMove={handleMoveSection}
                onInsertAfter={(idx, type) => handleAddSection(type, idx + 1)}
                onAddFirst={type => handleAddSection(type, 0)}
              />
            )}

            {viewMode === 'preview' && (
              <div
                className={`w-full h-full flex flex-col items-center p-6 overflow-auto ${
                  darkPreview ? 'bg-zinc-950' : 'bg-muted/40'
                }`}
              >
                <div
                  className="rounded-xl shadow-2xl overflow-hidden border bg-white transition-all duration-200 w-full"
                  style={{ maxWidth: `${targetCanvasWidth + 32}px` }}
                >
                  <div className="px-4 py-3 border-b bg-slate-50 text-sm flex flex-col gap-0.5">
                    <div className="font-bold text-slate-900 truncate">
                      {subject || '(No subject)'}
                    </div>
                    <div className="text-slate-500 truncate">
                      {previewText || 'No preview text set'}
                    </div>
                  </div>
                  <iframe
                    srcDoc={generatedHtml}
                    title="Live Email Preview"
                    className="w-full border-0"
                    style={{
                      minHeight: '640px',
                      filter: darkPreview
                        ? 'invert(0.92) hue-rotate(180deg)'
                        : undefined,
                    }}
                    sandbox="allow-same-origin"
                  />
                </div>
              </div>
            )}

            {(viewMode === 'html' || viewMode === 'text') && (
              <div className="w-full h-full p-5 bg-slate-950 text-slate-100 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="text-sm font-mono text-slate-300">
                    {viewMode === 'html'
                      ? `Compiled Responsive HTML (${qualityReport.htmlSizeKb} KB)`
                      : 'Auto-Generated MIME Plain-Text Fallback'}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        viewMode === 'html' ? generatedHtml : generatedText,
                      );
                      setHasCopiedCode(true);
                      toast.success('Copied to clipboard.');
                      setTimeout(() => setHasCopiedCode(false), 1800);
                    }}
                    className="h-8 text-sm gap-1.5"
                  >
                    {hasCopiedCode ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <pre className="flex-1 overflow-auto text-sm font-mono leading-relaxed whitespace-pre-wrap select-all">
                  {viewMode === 'html' ? generatedHtml : generatedText}
                </pre>
              </div>
            )}
          </main>

          {/* Right Panel: Inspector / Canvas Theme / Deliverability Audit */}
          {viewMode === 'studio' && (
            <BlockInspectorPanel
              activeTab={inspectorTab}
              onTabChange={setInspectorTab}
              selectedSection={selectedSection}
              focusedField={focusedField}
              settings={settings}
              subject={subject}
              previewText={previewText}
              showEnvelopeFields={showEnvelopeFields}
              qualityReport={qualityReport}
              disabled={disabled}
              onUpdateSection={handleUpdateSection}
              onUpdateSettings={handleUpdateSettings}
              onChangeSubject={setSubject}
              onChangePreviewText={setPreviewText}
            />
          )}
        </div>

        {/* DragOverlay visual feedback */}
        <DragOverlay>
          {activeDragId && (
            <div className="rounded-lg border-2 border-primary bg-card px-3.5 py-2 shadow-xl text-sm font-semibold flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>
                {activeLibraryType
                  ? `Insert ${getSectionLabel(activeLibraryType)}`
                  : 'Reordering block'}
              </span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Test Send Modal */}
      {onSendTest && (
        <TestEmailDialog
          open={testDialogOpen}
          onOpenChange={setTestDialogOpen}
          onSendTest={async email => {
            if (saveBeforeTest && isDirty && !disabled) {
              const saved = await handleSave();
              if (!saved) {
                return {
                  success: false,
                  error: 'Save changes failed before sending test email.',
                };
              }
            }
            return onSendTest({
              email,
              subject: subject.trim() || title,
              previewText: previewText.trim() || null,
              htmlContent: generatedHtml,
            });
          }}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Droppable Artboard Canvas Wrapper
// ---------------------------------------------------------------------------

function StudioCanvasDropZone({
  sections,
  settings,
  widthPx,
  zoomPercent,
  darkPreview,
  selectedSectionId,
  focusedField,
  disabled,
  onSelect,
  onUpdate,
  onDelete,
  onDuplicate,
  onMove,
  onInsertAfter,
  onAddFirst,
}: {
  sections: BuilderSection[];
  settings: BuilderSettings;
  widthPx: number;
  zoomPercent: number;
  darkPreview: boolean;
  selectedSectionId: string | null;
  focusedField: string | null;
  disabled: boolean;
  onSelect: (id: string, field?: string | null) => void;
  onUpdate: (updated: BuilderSection) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onMove: (id: string, direction: 'up' | 'down') => void;
  onInsertAfter: (index: number, type: SectionType) => void;
  onAddFirst: (type: SectionType) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'studio-canvas-dropzone',
  });

  const fontStack = resolveBuilderFontStack(settings.fontFamily);
  const scale = zoomPercent / 100;

  return (
    <div
      ref={setNodeRef}
      className="w-full min-h-full py-10 px-6 flex justify-center items-start"
    >
      <div
        style={{
          width: `${widthPx}px`,
          maxWidth: '100%',
          transform: `scale(${scale})`,
          transformOrigin: 'top center',
          fontFamily: fontStack,
          backgroundColor: settings.contentBackgroundColor || '#ffffff',
          borderRadius: `${settings.borderRadius ?? 12}px`,
          borderColor: settings.borderColor || '#e2e8f0',
          filter: darkPreview ? 'invert(0.92) hue-rotate(180deg)' : undefined,
        }}
        className={`relative border shadow-xl transition-all duration-150 ${
          isOver ? 'ring-2 ring-primary ring-offset-4' : ''
        }`}
      >
        <div className="mb-1.5 -mt-6 flex items-center justify-between text-sm font-mono text-muted-foreground tabular-nums">
          <span>Email Frame · {widthPx}px</span>
          <span>Click any text to edit inline</span>
        </div>

        <SortableContext
          items={sections.map(s => s.id)}
          strategy={verticalListSortingStrategy}
        >
          {sections.length === 0 ? (
            <div className="p-10 text-center space-y-4">
              <p className="text-base font-semibold text-slate-700">
                Your canvas is empty
              </p>
              <p className="text-sm text-slate-500">
                Drag blocks from the left sidebar or start with a quick block:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {EMAIL_SECTION_CATALOG.slice(0, 6).map(item => (
                  <Button
                    key={item.type}
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    onClick={() => onAddFirst(item.type)}
                    className="h-8 text-sm gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <div
              className="overflow-visible"
              style={{ borderRadius: `${settings.borderRadius ?? 12}px` }}
            >
              {sections.map((sec, idx) => (
                <CanvasBlockRenderer
                  key={sec.id}
                  section={sec}
                  settings={settings}
                  index={idx}
                  totalCount={sections.length}
                  isSelected={sec.id === selectedSectionId}
                  focusedField={
                    sec.id === selectedSectionId ? focusedField : null
                  }
                  disabled={disabled}
                  onSelect={field => onSelect(sec.id, field)}
                  onUpdate={onUpdate}
                  onDelete={() => onDelete(sec.id)}
                  onDuplicate={() => onDuplicate(sec.id)}
                  onMoveUp={() => onMove(sec.id, 'up')}
                  onMoveDown={() => onMove(sec.id, 'down')}
                  onInsertAfter={type => onInsertAfter(idx, type)}
                />
              ))}
            </div>
          )}
        </SortableContext>
      </div>
    </div>
  );
}
