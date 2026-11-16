'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Workflow,
  ArrowLeft,
  Save,
  Rocket,
  CheckCircle2,
  AlertCircle,
  Clock,
  Mail,
  Tag,
  List,
  GitBranch,
  Plus,
  Trash2,
  Sparkles,
  Zap,
  Settings,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ShieldCheck,
  MousePointer,
  X,
} from 'lucide-react';
import type {
  WorkflowDetailResponse,
  WorkflowNodeDto,
  WorkflowEdgeDto,
  WorkflowNodeType,
} from '@repo/validation';
import { saveWorkflowGraph, publishWorkflow } from '@/lib/actions/automation';
import { Button } from '@repo/ui/components/button';
import { Badge } from '@repo/ui/components/badge';
import { Input } from '@repo/ui/components/input';
import { Textarea } from '@repo/ui/components/textarea';
import { Label } from '@repo/ui/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@repo/ui/components/select';

export interface WorkflowResourceOption {
  id: string;
  name: string;
  extra?: string;
}

const EMPTY_SELECT_SENTINEL = '__empty__';

function BuilderSelect({
  value,
  onValueChange,
  emptyLabel,
  placeholder,
  options,
}: {
  value: string;
  onValueChange: (val: string) => void;
  emptyLabel?: string;
  placeholder?: string;
  options: { value: string; label: string }[];
}) {
  const effectiveValue =
    value || (emptyLabel !== undefined ? EMPTY_SELECT_SENTINEL : '');

  return (
    <Select
      value={effectiveValue}
      onValueChange={next =>
        onValueChange(next === EMPTY_SELECT_SENTINEL ? '' : next)
      }
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder || emptyLabel || 'Select...'} />
      </SelectTrigger>
      <SelectContent>
        {emptyLabel !== undefined && (
          <SelectItem value={EMPTY_SELECT_SENTINEL}>{emptyLabel}</SelectItem>
        )}
        {options.map(opt => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface WorkflowBuilderProps {
  workflow: WorkflowDetailResponse;
  tags?: WorkflowResourceOption[];
  lists?: WorkflowResourceOption[];
  campaigns?: WorkflowResourceOption[];
  templates?: WorkflowResourceOption[];
  senderIdentities?: WorkflowResourceOption[];
}

const PALETTE_ITEMS: {
  type: WorkflowNodeType;
  subType: string;
  name: string;
  category: 'TRIGGER' | 'ACTION' | 'CONDITION' | 'DELAY';
  description: string;
  defaultConfig: Record<string, any>;
}[] = [
  // Triggers
  {
    type: 'TRIGGER',
    subType: 'CONTACT_ADDED',
    name: 'Contact Created',
    category: 'TRIGGER',
    description: 'Fires when a new contact is added',
    defaultConfig: {},
  },
  {
    type: 'TRIGGER',
    subType: 'TAG_ADDED',
    name: 'Tag Added',
    category: 'TRIGGER',
    description: 'Fires when a specific tag is attached to a contact',
    defaultConfig: { tagId: '' },
  },
  {
    type: 'TRIGGER',
    subType: 'LIST_JOINED',
    name: 'List Joined',
    category: 'TRIGGER',
    description: 'Fires when a contact joins a specific list',
    defaultConfig: { listId: '' },
  },
  {
    type: 'TRIGGER',
    subType: 'CAMPAIGN_COMPLETED',
    name: 'Campaign Completed',
    category: 'TRIGGER',
    description: 'Fires when a broadcast campaign completes delivery',
    defaultConfig: { campaignId: '' },
  },

  // Actions
  {
    type: 'ACTION',
    subType: 'SEND_EMAIL',
    name: 'Send 1:1 Email',
    category: 'ACTION',
    description: 'Send a personalized template or custom email directly',
    defaultConfig: {
      templateId: '',
      subject: '',
      html: '',
      senderIdentityId: '',
    },
  },
  {
    type: 'ACTION',
    subType: 'SEND_CAMPAIGN',
    name: 'Send Email Campaign',
    category: 'ACTION',
    description: 'Dispatches an existing email campaign to contact',
    defaultConfig: { campaignId: '', templateId: '' },
  },
  {
    type: 'ACTION',
    subType: 'ADD_TAG',
    name: 'Add Tag',
    category: 'ACTION',
    description: 'Applies a tag to the contact profile',
    defaultConfig: { tagId: '', tagName: 'VIP' },
  },
  {
    type: 'ACTION',
    subType: 'REMOVE_TAG',
    name: 'Remove Tag',
    category: 'ACTION',
    description: 'Removes a tag from the contact profile',
    defaultConfig: { tagId: '' },
  },
  {
    type: 'ACTION',
    subType: 'ADD_TO_LIST',
    name: 'Add to List',
    category: 'ACTION',
    description: 'Subscribes contact to an audience list',
    defaultConfig: { listId: '' },
  },

  // Conditions
  {
    type: 'CONDITION',
    subType: 'HAS_TAG',
    name: 'Has Tag?',
    category: 'CONDITION',
    description: 'Check if contact possesses a specific tag',
    defaultConfig: { tagId: '' },
  },
  {
    type: 'CONDITION',
    subType: 'IN_LIST',
    name: 'In List?',
    category: 'CONDITION',
    description: 'Check if contact belongs to a specific list',
    defaultConfig: { listId: '' },
  },
  {
    type: 'CONDITION',
    subType: 'EMAIL_OPENED',
    name: 'Opened Email?',
    category: 'CONDITION',
    description: 'Check if contact opened previous campaign email',
    defaultConfig: { campaignId: '' },
  },

  // Delays
  {
    type: 'DELAY',
    subType: 'WAIT_DURATION',
    name: 'Wait Duration',
    category: 'DELAY',
    description: 'Pause progression for minutes, hours, or days',
    defaultConfig: {
      delayValue: 2,
      delayUnit: 'days',
      duration: 2,
      unit: 'DAYS',
    },
  },
];

export function WorkflowBuilder({
  workflow,
  tags = [],
  lists = [],
  campaigns = [],
  templates = [],
  senderIdentities = [],
}: WorkflowBuilderProps) {
  const router = useRouter();
  const [nodes, setNodes] = useState<WorkflowNodeDto[]>(
    workflow.version.nodes || [],
  );
  const [edges, setEdges] = useState<WorkflowEdgeDto[]>(
    workflow.version.edges || [],
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    nodes.length > 0 ? nodes[0]!.nodeId : null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [connectingSourceId, setConnectingSourceId] = useState<string | null>(
    null,
  );
  const [connectingHandle, setConnectingHandle] = useState<string | undefined>(
    undefined,
  );
  const [zoomLevel, setZoomLevel] = useState(1);

  const selectedNode = nodes.find(n => n.nodeId === selectedNodeId);

  // Auto layout initial positions if all 0
  useEffect(() => {
    if (
      nodes.length > 0 &&
      nodes.every(n => n.positionX === 0 && n.positionY === 0)
    ) {
      const updated = nodes.map((n, i) => ({
        ...n,
        positionX: 300,
        positionY: 80 + i * 160,
      }));
      setNodes(updated);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Add node onto canvas
  const handleAddNode = (paletteItem: (typeof PALETTE_ITEMS)[0]) => {
    const newNodeId = `node_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Position below current bottom-most node
    const maxY = nodes.reduce((max, n) => Math.max(max, n.positionY), 40);
    const newNode: WorkflowNodeDto = {
      nodeId: newNodeId,
      type: paletteItem.type,
      subType: paletteItem.subType,
      name: paletteItem.name,
      config: { ...paletteItem.defaultConfig },
      positionX: 300,
      positionY: maxY + 160,
    };

    setNodes(prev => [...prev, newNode]);
    setSelectedNodeId(newNodeId);

    // If there is an active connecting source, automatically connect
    if (connectingSourceId) {
      const newEdgeId = `edge_${connectingSourceId}_${newNodeId}`;
      setEdges(prev => [
        ...prev,
        {
          edgeId: newEdgeId,
          sourceNodeId: connectingSourceId,
          targetNodeId: newNodeId,
          sourceHandle: connectingHandle,
        },
      ]);
      setConnectingSourceId(null);
      setConnectingHandle(undefined);
    }
  };

  // Connect two nodes
  const handleStartConnect = (sourceNodeId: string, handle?: string) => {
    setConnectingSourceId(sourceNodeId);
    setConnectingHandle(handle);
  };

  const handleCompleteConnect = (targetNodeId: string) => {
    if (!connectingSourceId || connectingSourceId === targetNodeId) {
      setConnectingSourceId(null);
      setConnectingHandle(undefined);
      return;
    }

    // Check if edge already exists
    const existing = edges.find(
      e =>
        e.sourceNodeId === connectingSourceId &&
        e.targetNodeId === targetNodeId &&
        e.sourceHandle === connectingHandle,
    );

    if (!existing) {
      const edgeId = `edge_${connectingSourceId}_${targetNodeId}_${Date.now()}`;
      setEdges(prev => [
        ...prev,
        {
          edgeId,
          sourceNodeId: connectingSourceId,
          targetNodeId,
          sourceHandle: connectingHandle,
        },
      ]);
    }

    setConnectingSourceId(null);
    setConnectingHandle(undefined);
  };

  // Delete node and its attached edges
  const handleDeleteNode = (nodeId: string) => {
    setNodes(prev => prev.filter(n => n.nodeId !== nodeId));
    setEdges(prev =>
      prev.filter(e => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId),
    );
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
    }
  };

  // Delete edge
  const handleDeleteEdge = (edgeId: string) => {
    setEdges(prev => prev.filter(e => e.edgeId !== edgeId));
  };

  // Update selected node config
  const handleUpdateConfig = (key: string, value: any) => {
    if (!selectedNodeId) return;
    setNodes(prev =>
      prev.map(n => {
        if (n.nodeId !== selectedNodeId) return n;
        return {
          ...n,
          config: {
            ...n.config,
            [key]: value,
          },
        };
      }),
    );
  };

  // Update selected node name
  const handleUpdateName = (name: string) => {
    if (!selectedNodeId) return;
    setNodes(prev =>
      prev.map(n => (n.nodeId === selectedNodeId ? { ...n, name } : n)),
    );
  };

  // Validate Graph
  const validateGraph = (): { isValid: boolean; error?: string } => {
    const triggerNodes = nodes.filter(n => n.type === 'TRIGGER');
    if (triggerNodes.length === 0) {
      return {
        isValid: false,
        error: 'Workflow must have at least one Trigger node.',
      };
    }
    if (nodes.length < 2) {
      return {
        isValid: false,
        error: 'Add at least one Action or Condition node.',
      };
    }
    return { isValid: true };
  };

  // Save Draft Graph
  const handleSaveDraft = async () => {
    setIsSaving(true);
    setStatusMessage(null);

    const res = await saveWorkflowGraph(workflow.id, {
      nodes,
      edges,
    });

    setIsSaving(false);
    if (res.success) {
      setStatusMessage({ type: 'success', text: 'Draft saved successfully.' });
      setTimeout(() => setStatusMessage(null), 3000);
    } else {
      setStatusMessage({
        type: 'error',
        text: res.error || 'Failed to save draft.',
      });
    }
  };

  // Publish & Activate Workflow
  const handlePublish = async () => {
    const validation = validateGraph();
    if (!validation.isValid) {
      setStatusMessage({
        type: 'error',
        text: validation.error || 'Validation failed.',
      });
      return;
    }

    setIsPublishing(true);
    setStatusMessage(null);

    // Save current graph first
    await saveWorkflowGraph(workflow.id, { nodes, edges });

    const res = await publishWorkflow(workflow.id);
    setIsPublishing(false);

    if (res.success) {
      setStatusMessage({
        type: 'success',
        text: 'Workflow published & activated!',
      });
      router.refresh();
      setTimeout(() => {
        router.push(`/automation/${workflow.id}`);
      }, 1200);
    } else {
      setStatusMessage({
        type: 'error',
        text: res.error || 'Failed to publish workflow.',
      });
    }
  };

  const getNodeColor = (type: WorkflowNodeType) => {
    switch (type) {
      case 'TRIGGER':
        return 'border-success/40 bg-success-subtle/30 hover:border-success';
      case 'ACTION':
        return 'border-info/40 bg-info-subtle/30 hover:border-info';
      case 'CONDITION':
        return 'border-warning/40 bg-warning-subtle/30 hover:border-warning';
      case 'DELAY':
        return 'border-primary/40 bg-primary/5 hover:border-primary';
      default:
        return 'border-border bg-card';
    }
  };

  const getNodeIcon = (type: WorkflowNodeType, subType: string) => {
    switch (type) {
      case 'TRIGGER':
        return <Zap className="w-4 h-4 text-success-text" />;
      case 'ACTION':
        if (subType.includes('CAMPAIGN'))
          return <Mail className="w-4 h-4 text-info-text" />;
        if (subType.includes('TAG'))
          return <Tag className="w-4 h-4 text-info-text" />;
        return <List className="w-4 h-4 text-info-text" />;
      case 'CONDITION':
        return <GitBranch className="w-4 h-4 text-warning-text" />;
      case 'DELAY':
        return <Clock className="w-4 h-4 text-primary" />;
      default:
        return <Workflow className="w-4 h-4" />;
    }
  };

  return (
    <div className="h-[calc(100vh-5.5rem)] flex flex-col rounded-xl border border-border bg-card overflow-hidden select-none">
      {/* Top Builder Navigation & Toolbar */}
      <header className="h-14 border-b border-border bg-card px-4 flex items-center justify-between gap-4 shrink-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link
              href={`/automation/${workflow.id}`}
              aria-label="Back to workflow overview"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm sm:text-base font-semibold text-foreground truncate max-w-xs sm:max-w-md">
              {workflow.name}
            </span>
            <Badge variant="neutral" className="font-mono tabular-nums shrink-0">
              v{workflow.currentVersion}
            </Badge>
          </div>
        </div>

        {/* Action Status Notifications */}
        {statusMessage && (
          <div
            className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1.5 animate-in fade-in zoom-in-95 ${
              statusMessage.type === 'success'
                ? 'bg-success-subtle text-success-text border border-success/20'
                : 'bg-destructive-subtle text-destructive-text border border-destructive/20'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Toolbar Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSaveDraft}
            disabled={isSaving || isPublishing}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
          </Button>

          <Button
            size="sm"
            onClick={handlePublish}
            disabled={isPublishing || isSaving}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{isPublishing ? 'Publishing...' : 'Publish & Activate'}</span>
          </Button>
        </div>
      </header>

      {/* Main Workspace (Sidebar Palette + Visual Canvas + Property Drawer) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Node Palette */}
        <aside className="w-72 border-r border-border bg-card flex flex-col shrink-0 z-10 overflow-y-auto">
          <div className="p-3.5 border-b border-border">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Add Steps
            </span>
            <p className="text-sm text-muted-foreground mt-0.5">
              Click to add node to workflow
            </p>
          </div>

          <div className="p-3 space-y-4">
            {/* Triggers */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-success-text uppercase tracking-wider flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" /> Triggers
              </span>
              <div className="space-y-1">
                {PALETTE_ITEMS.filter(p => p.category === 'TRIGGER').map(
                  item => (
                    <button
                      key={item.subType}
                      type="button"
                      onClick={() => handleAddNode(item)}
                      className="w-full p-2.5 rounded-lg text-left bg-muted/40 hover:bg-success-subtle/60 border border-transparent hover:border-success/30 transition-colors flex items-center gap-2.5 group"
                    >
                      <span className="p-1.5 rounded-md bg-success-subtle text-success-text shrink-0">
                        {getNodeIcon(item.type, item.subType)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[15px] font-medium text-foreground truncate">
                          {item.name}
                        </div>
                        <div className="text-sm text-muted-foreground truncate">
                          {item.description}
                        </div>
                      </div>
                    </button>
                  ),
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-info-text uppercase tracking-wider flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> Actions
              </span>
              <div className="space-y-1">
                {PALETTE_ITEMS.filter(p => p.category === 'ACTION').map(
                  item => (
                    <button
                      key={item.subType}
                      type="button"
                      onClick={() => handleAddNode(item)}
                      className="w-full p-2.5 rounded-lg text-left bg-muted/40 hover:bg-info-subtle/60 border border-transparent hover:border-info/30 transition-colors flex items-center gap-2.5 group"
                    >
                      <span className="p-1.5 rounded-md bg-info-subtle text-info-text shrink-0">
                        {getNodeIcon(item.type, item.subType)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[15px] font-medium text-foreground truncate">
                          {item.name}
                        </div>
                        <div className="text-sm text-muted-foreground truncate">
                          {item.description}
                        </div>
                      </div>
                    </button>
                  ),
                )}
              </div>
            </div>

            {/* Conditions */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-warning-text uppercase tracking-wider flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5" /> Conditions
              </span>
              <div className="space-y-1">
                {PALETTE_ITEMS.filter(p => p.category === 'CONDITION').map(
                  item => (
                    <button
                      key={item.subType}
                      type="button"
                      onClick={() => handleAddNode(item)}
                      className="w-full p-2.5 rounded-lg text-left bg-muted/40 hover:bg-warning-subtle/60 border border-transparent hover:border-warning/30 transition-colors flex items-center gap-2.5 group"
                    >
                      <span className="p-1.5 rounded-md bg-warning-subtle text-warning-text shrink-0">
                        {getNodeIcon(item.type, item.subType)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[15px] font-medium text-foreground truncate">
                          {item.name}
                        </div>
                        <div className="text-sm text-muted-foreground truncate">
                          {item.description}
                        </div>
                      </div>
                    </button>
                  ),
                )}
              </div>
            </div>

            {/* Delays */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Delays &amp; Timing
              </span>
              <div className="space-y-1">
                {PALETTE_ITEMS.filter(p => p.category === 'DELAY').map(item => (
                  <button
                    key={item.subType}
                    type="button"
                    onClick={() => handleAddNode(item)}
                    className="w-full p-2.5 rounded-lg text-left bg-muted/40 hover:bg-primary/10 border border-transparent hover:border-primary/30 transition-colors flex items-center gap-2.5 group"
                  >
                    <span className="p-1.5 rounded-md bg-primary/10 text-primary shrink-0">
                      {getNodeIcon(item.type, item.subType)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-medium text-foreground truncate">
                        {item.name}
                      </div>
                      <div className="text-sm text-muted-foreground truncate">
                        {item.description}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Center Visual Canvas */}
        <main className="flex-1 bg-muted/25 relative overflow-auto p-8 flex flex-col items-center">
          {/* Canvas Background Grid */}
          <div
            className="absolute inset-0 pointer-events-none text-foreground/15"
            style={{
              backgroundImage:
                'radial-gradient(circle, currentColor 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />

          {/* Canvas Zoom Controls */}
          <div className="absolute bottom-5 left-5 z-10 flex items-center gap-1 p-1 bg-card/95 backdrop-blur-sm border border-border rounded-lg shadow-sm">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setZoomLevel(z => Math.max(0.6, z - 0.1))}
              aria-label="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            <span className="px-2 text-sm font-mono font-medium tabular-nums text-foreground">
              {Math.round(zoomLevel * 100)}%
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setZoomLevel(z => Math.min(1.4, z + 0.1))}
              aria-label="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </Button>
          </div>

          {/* Active Connecting Helper Banner */}
          {connectingSourceId && (
            <div className="sticky top-2 z-20 mb-2 flex items-center gap-3 px-4 py-2 rounded-full bg-warning-subtle border border-warning/40 text-warning-text text-sm font-medium shadow-sm backdrop-blur-sm">
              <span>
                Connecting{' '}
                <strong>
                  {nodes.find(n => n.nodeId === connectingSourceId)?.name ||
                    'step'}
                </strong>
                {connectingHandle
                  ? ` (${connectingHandle.toUpperCase()} branch)`
                  : ''}{' '}
                — click target step below or add a new step from the left panel.
              </span>
              <button
                type="button"
                onClick={() => {
                  setConnectingSourceId(null);
                  setConnectingHandle(undefined);
                }}
                className="px-2 py-0.5 rounded-full bg-background/90 hover:bg-background text-foreground font-semibold"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Node Flow Representation */}
          <div
            className="relative min-w-125 flex flex-col items-center space-y-8 py-8 transition-transform origin-top"
            style={{ transform: `scale(${zoomLevel})` }}
          >
            {nodes.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-border rounded-xl bg-card/80">
                <Workflow className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-base font-semibold text-foreground">
                  Canvas is empty
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Click a Trigger from the left sidebar to begin your journey.
                </p>
              </div>
            ) : (
              nodes.map((node, index) => {
                const isSelected = node.nodeId === selectedNodeId;
                const isConnectingSource = node.nodeId === connectingSourceId;

                return (
                  <div
                    key={node.nodeId}
                    className="flex flex-col items-center group relative"
                  >
                    {/* Node Card */}
                    <div
                      onClick={() => {
                        if (
                          connectingSourceId &&
                          connectingSourceId !== node.nodeId
                        ) {
                          handleCompleteConnect(node.nodeId);
                        } else {
                          setSelectedNodeId(node.nodeId);
                        }
                      }}
                      className={`w-72 p-4 rounded-xl border-2 shadow-sm transition-all cursor-pointer relative bg-card ${getNodeColor(
                        node.type,
                      )} ${
                        isSelected
                          ? 'ring-4 ring-primary/20 border-primary scale-[1.02]'
                          : ''
                      } ${isConnectingSource ? 'ring-4 ring-warning/25 border-warning' : ''}`}
                    >
                      {/* Node Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-background/80 shadow-xs">
                            {getNodeIcon(node.type, node.subType)}
                          </span>
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {node.type}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            handleDeleteNode(node.nodeId);
                          }}
                          className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10"
                          aria-label={`Delete ${node.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Node Title */}
                      <div className="mt-2 text-[15px] font-semibold text-foreground line-clamp-1">
                        {node.name}
                      </div>

                      {/* Node Config Summary */}
                      <div className="mt-1 text-sm text-muted-foreground">
                        {node.type === 'DELAY' && (
                          <span className="tabular-nums">
                            Wait{' '}
                            {node.config.delayValue ??
                              node.config.duration ??
                              1}{' '}
                            {String(
                              node.config.delayUnit ||
                                node.config.unit ||
                                'DAYS',
                            ).toUpperCase()}
                          </span>
                        )}
                        {node.type === 'TRIGGER' && (
                          <span>
                            {node.subType.replace(/_/g, ' ')}
                            {node.config.tagId &&
                              ` (${tags.find(t => t.id === node.config.tagId)?.name || node.config.tagId})`}
                            {node.config.listId &&
                              ` (${lists.find(l => l.id === node.config.listId)?.name || node.config.listId})`}
                            {node.config.campaignId &&
                              ` (${campaigns.find(c => c.id === node.config.campaignId)?.name || node.config.campaignId})`}
                          </span>
                        )}
                        {node.type === 'ACTION' && (
                          <span>
                            {node.subType.replace(/_/g, ' ')}
                            {node.config.templateId &&
                              ` • ${templates.find(t => t.id === node.config.templateId)?.name || node.config.templateId}`}
                            {node.config.campaignId &&
                              ` • ${campaigns.find(c => c.id === node.config.campaignId)?.name || node.config.campaignId}`}
                            {(node.config.tagId || node.config.tagName) &&
                              ` • ${tags.find(t => t.id === node.config.tagId)?.name || node.config.tagName || node.config.tagId}`}
                            {node.config.listId &&
                              ` • ${lists.find(l => l.id === node.config.listId)?.name || node.config.listId}`}
                          </span>
                        )}
                        {node.type === 'CONDITION' && (
                          <span>
                            Check: {node.subType.replace(/_/g, ' ')}
                            {node.config.tagId &&
                              ` • ${tags.find(t => t.id === node.config.tagId)?.name || node.config.tagId}`}
                            {node.config.listId &&
                              ` • ${lists.find(l => l.id === node.config.listId)?.name || node.config.listId}`}
                          </span>
                        )}
                      </div>

                      {/* Outgoing Branch Connections */}
                      {edges.some(e => e.sourceNodeId === node.nodeId) && (
                        <div className="mt-2 pt-2 border-t border-border flex flex-wrap gap-1.5">
                          {edges
                            .filter(e => e.sourceNodeId === node.nodeId)
                            .map(edge => {
                              const targetNode = nodes.find(
                                n => n.nodeId === edge.targetNodeId,
                              );
                              const branchBadge =
                                edge.sourceHandle === 'yes'
                                  ? 'bg-success-subtle text-success-text'
                                  : edge.sourceHandle === 'no'
                                    ? 'bg-destructive-subtle text-destructive-text'
                                    : 'bg-muted text-muted-foreground';
                              return (
                                <span
                                  key={edge.edgeId}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${branchBadge}`}
                                >
                                  <span>
                                    {edge.sourceHandle
                                      ? `${edge.sourceHandle.toUpperCase()} → `
                                      : 'Next → '}
                                    {targetNode?.name || 'Deleted step'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={ev => {
                                      ev.stopPropagation();
                                      handleDeleteEdge(edge.edgeId);
                                    }}
                                    className="hover:opacity-70"
                                    title="Remove connection"
                                    aria-label="Remove connection"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              );
                            })}
                        </div>
                      )}

                      {/* Connection Handles */}
                      {node.type === 'CONDITION' ? (
                        <div className="mt-3 pt-2 border-t border-border flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              handleStartConnect(node.nodeId, 'yes');
                            }}
                            className="px-3 py-1 rounded-md text-sm font-semibold bg-success-subtle text-success-text hover:opacity-90 flex items-center gap-1"
                          >
                            <span>YES Branch</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              handleStartConnect(node.nodeId, 'no');
                            }}
                            className="px-3 py-1 rounded-md text-sm font-semibold bg-destructive-subtle text-destructive-text hover:opacity-90 flex items-center gap-1"
                          >
                            <span>NO Branch</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="mt-2.5 flex justify-center">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              handleStartConnect(node.nodeId);
                            }}
                            className="p-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-colors shadow-xs"
                            title="Connect to next step"
                            aria-label="Connect to next step"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Step Connector Line to Next Item */}
                    {index < nodes.length - 1 && (
                      <div className="h-8 w-px bg-border my-1 relative flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-primary" />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </main>

        {/* Right Property Inspector Drawer */}
        <aside className="w-80 border-l border-border bg-card flex flex-col shrink-0 z-10 overflow-y-auto">
          <div className="p-3.5 border-b border-border flex items-center gap-2">
            <Settings className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Step Properties
            </span>
          </div>

          {selectedNode ? (
            <div className="p-4 space-y-5">
              {/* Step Name */}
              <div className="space-y-1.5">
                <Label htmlFor="node-step-name">Step Name</Label>
                <Input
                  id="node-step-name"
                  type="text"
                  value={selectedNode.name}
                  onChange={e => handleUpdateName(e.target.value)}
                />
              </div>

              {/* Step Type Info */}
              <div className="p-3 rounded-lg bg-muted/40 border border-border space-y-1">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Node Type
                </div>
                <div className="text-[15px] font-semibold text-foreground">
                  {selectedNode.type} &mdash; {selectedNode.subType}
                </div>
              </div>

              {/* Dynamic Property Form */}
              {selectedNode.type === 'TRIGGER' && (
                <div className="space-y-3">
                  {(selectedNode.subType === 'TAG_ADDED' ||
                    selectedNode.subType === 'TAG_REMOVED') && (
                    <div className="space-y-1.5">
                      <Label>Trigger Tag</Label>
                      <BuilderSelect
                        value={selectedNode.config.tagId || ''}
                        onValueChange={val => handleUpdateConfig('tagId', val)}
                        emptyLabel="Any tag (or select one)"
                        options={tags
                          .filter(t => Boolean(t.id))
                          .map(t => ({ value: t.id, label: t.name }))}
                      />
                    </div>
                  )}

                  {(selectedNode.subType === 'LIST_JOINED' ||
                    selectedNode.subType === 'LIST_LEFT') && (
                    <div className="space-y-1.5">
                      <Label>Trigger List</Label>
                      <BuilderSelect
                        value={selectedNode.config.listId || ''}
                        onValueChange={val => handleUpdateConfig('listId', val)}
                        emptyLabel="Any list (or select one)"
                        options={lists
                          .filter(l => Boolean(l.id))
                          .map(l => ({ value: l.id, label: l.name }))}
                      />
                    </div>
                  )}

                  {selectedNode.subType === 'CAMPAIGN_COMPLETED' && (
                    <div className="space-y-1.5">
                      <Label>Trigger Campaign</Label>
                      <BuilderSelect
                        value={selectedNode.config.campaignId || ''}
                        onValueChange={val =>
                          handleUpdateConfig('campaignId', val)
                        }
                        emptyLabel="Any campaign (or select one)"
                        options={campaigns
                          .filter(c => Boolean(c.id))
                          .map(c => ({ value: c.id, label: c.name }))}
                      />
                    </div>
                  )}

                  {selectedNode.subType === 'CONTACT_ADDED' && (
                    <p className="text-sm text-muted-foreground">
                      Automatically enrolls every newly created contact in this
                      workspace.
                    </p>
                  )}
                </div>
              )}

              {selectedNode.type === 'DELAY' && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="delay-duration">Wait Duration</Label>
                    <Input
                      id="delay-duration"
                      type="number"
                      min={1}
                      value={
                        selectedNode.config.delayValue ??
                        selectedNode.config.duration ??
                        1
                      }
                      onChange={e => {
                        const val = Math.max(1, Number(e.target.value) || 1);
                        setNodes(prev =>
                          prev.map(n =>
                            n.nodeId === selectedNode.nodeId
                              ? {
                                  ...n,
                                  config: {
                                    ...n.config,
                                    delayValue: val,
                                    duration: val,
                                  },
                                }
                              : n,
                          ),
                        );
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Time Unit</Label>
                    <BuilderSelect
                      value={String(
                        selectedNode.config.delayUnit ||
                          selectedNode.config.unit ||
                          'DAYS',
                      ).toUpperCase()}
                      onValueChange={val => {
                        const upper = val.toUpperCase();
                        const lower = val.toLowerCase();
                        setNodes(prev =>
                          prev.map(n =>
                            n.nodeId === selectedNode.nodeId
                              ? {
                                  ...n,
                                  config: {
                                    ...n.config,
                                    delayUnit: lower,
                                    unit: upper,
                                  },
                                }
                              : n,
                          ),
                        );
                      }}
                      options={[
                        { value: 'MINUTES', label: 'Minutes' },
                        { value: 'HOURS', label: 'Hours' },
                        { value: 'DAYS', label: 'Days' },
                      ]}
                    />
                  </div>
                </div>
              )}

              {selectedNode.type === 'ACTION' &&
                (selectedNode.subType === 'ADD_TAG' ||
                  selectedNode.subType === 'REMOVE_TAG') && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label>Select Tag</Label>
                      <BuilderSelect
                        value={selectedNode.config.tagId || ''}
                        onValueChange={val => {
                          const picked = tags.find(t => t.id === val);
                          setNodes(prev =>
                            prev.map(n =>
                              n.nodeId === selectedNode.nodeId
                                ? {
                                    ...n,
                                    config: {
                                      ...n.config,
                                      tagId: val,
                                      tagName:
                                        picked?.name || n.config.tagName || '',
                                    },
                                  }
                                : n,
                            ),
                          );
                        }}
                        emptyLabel="Choose a tag..."
                        options={tags
                          .filter(t => Boolean(t.id))
                          .map(t => ({ value: t.id, label: t.name }))}
                      />
                    </div>
                    {selectedNode.subType === 'ADD_TAG' && (
                      <div className="space-y-1.5">
                        <Label
                          htmlFor="custom-tag-name"
                          className="text-sm font-medium text-muted-foreground"
                        >
                          Or Tag Name (auto-create if new)
                        </Label>
                        <Input
                          id="custom-tag-name"
                          type="text"
                          placeholder="e.g. VIP Customer"
                          value={selectedNode.config.tagName || ''}
                          onChange={e =>
                            handleUpdateConfig('tagName', e.target.value)
                          }
                        />
                      </div>
                    )}
                  </div>
                )}

              {selectedNode.type === 'ACTION' &&
                (selectedNode.subType === 'ADD_TO_LIST' ||
                  selectedNode.subType === 'REMOVE_FROM_LIST') && (
                  <div className="space-y-1.5">
                    <Label>Target List</Label>
                    <BuilderSelect
                      value={selectedNode.config.listId || ''}
                      onValueChange={val => handleUpdateConfig('listId', val)}
                      emptyLabel="Choose a list..."
                      options={lists
                        .filter(l => Boolean(l.id))
                        .map(l => ({ value: l.id, label: l.name }))}
                    />
                  </div>
                )}

              {selectedNode.type === 'ACTION' &&
                selectedNode.subType === 'SEND_EMAIL' && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label>Email Template</Label>
                      <BuilderSelect
                        value={selectedNode.config.templateId || ''}
                        onValueChange={val => {
                          const tpl = templates.find(t => t.id === val);
                          setNodes(prev =>
                            prev.map(n =>
                              n.nodeId === selectedNode.nodeId
                                ? {
                                    ...n,
                                    config: {
                                      ...n.config,
                                      templateId: val,
                                      subject:
                                        n.config.subject || tpl?.extra || '',
                                    },
                                  }
                                : n,
                            ),
                          );
                        }}
                        emptyLabel="Custom HTML (no template)"
                        options={templates
                          .filter(t => Boolean(t.id))
                          .map(t => ({ value: t.id, label: t.name }))}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Sender Identity (optional)</Label>
                      <BuilderSelect
                        value={selectedNode.config.senderIdentityId || ''}
                        onValueChange={val =>
                          handleUpdateConfig('senderIdentityId', val)
                        }
                        emptyLabel="Workspace Default Sender"
                        options={senderIdentities
                          .filter(s => Boolean(s.id))
                          .map(s => ({ value: s.id, label: s.name }))}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="send-email-subject">Subject Line</Label>
                      <Input
                        id="send-email-subject"
                        type="text"
                        placeholder="e.g. Welcome to Olynex, {{firstName}}!"
                        value={selectedNode.config.subject || ''}
                        onChange={e =>
                          handleUpdateConfig('subject', e.target.value)
                        }
                      />
                    </div>

                    {!selectedNode.config.templateId && (
                      <div className="space-y-1.5">
                        <Label htmlFor="custom-email-html">
                          Custom Email HTML
                        </Label>
                        <Textarea
                          id="custom-email-html"
                          rows={4}
                          placeholder="<p>Hi {{firstName}}, thanks for signing up!</p>"
                          value={selectedNode.config.html || ''}
                          onChange={e =>
                            handleUpdateConfig('html', e.target.value)
                          }
                          className="font-mono text-sm"
                        />
                      </div>
                    )}
                  </div>
                )}

              {selectedNode.type === 'ACTION' &&
                selectedNode.subType === 'SEND_CAMPAIGN' && (
                  <div className="space-y-1.5">
                    <Label>Target Campaign</Label>
                    <BuilderSelect
                      value={selectedNode.config.campaignId || ''}
                      onValueChange={val =>
                        handleUpdateConfig('campaignId', val)
                      }
                      emptyLabel="Select campaign..."
                      options={campaigns
                        .filter(c => Boolean(c.id))
                        .map(c => ({
                          value: c.id,
                          label: `${c.name}${c.extra ? ` (${c.extra})` : ''}`,
                        }))}
                    />
                  </div>
                )}

              {selectedNode.type === 'CONDITION' && (
                <div className="space-y-3">
                  {selectedNode.subType === 'HAS_TAG' && (
                    <div className="space-y-1.5">
                      <Label>Contact Has Tag</Label>
                      <BuilderSelect
                        value={selectedNode.config.tagId || ''}
                        onValueChange={val => handleUpdateConfig('tagId', val)}
                        emptyLabel="Choose a tag..."
                        options={tags
                          .filter(t => Boolean(t.id))
                          .map(t => ({ value: t.id, label: t.name }))}
                      />
                    </div>
                  )}

                  {selectedNode.subType === 'IN_LIST' && (
                    <div className="space-y-1.5">
                      <Label>Contact Is In List</Label>
                      <BuilderSelect
                        value={selectedNode.config.listId || ''}
                        onValueChange={val => handleUpdateConfig('listId', val)}
                        emptyLabel="Choose a list..."
                        options={lists
                          .filter(l => Boolean(l.id))
                          .map(l => ({ value: l.id, label: l.name }))}
                      />
                    </div>
                  )}

                  {(selectedNode.subType === 'EMAIL_OPENED' ||
                    selectedNode.subType === 'EMAIL_CLICKED') && (
                    <>
                      <div className="space-y-1.5">
                        <Label>Campaign (optional)</Label>
                        <BuilderSelect
                          value={selectedNode.config.campaignId || ''}
                          onValueChange={val =>
                            handleUpdateConfig('campaignId', val)
                          }
                          emptyLabel="Any recent email"
                          options={campaigns
                            .filter(c => Boolean(c.id))
                            .map(c => ({ value: c.id, label: c.name }))}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label
                          htmlFor="within-hours"
                          className="text-sm font-medium text-muted-foreground"
                        >
                          Within Hours (0 = all time)
                        </Label>
                        <Input
                          id="within-hours"
                          type="number"
                          min={0}
                          value={selectedNode.config.withinHours ?? 24}
                          onChange={e =>
                            handleUpdateConfig(
                              'withinHours',
                              Math.max(0, Number(e.target.value) || 0),
                            )
                          }
                        />
                      </div>
                    </>
                  )}

                  {selectedNode.subType === 'CONTACT_FIELD' && (
                    <>
                      <div className="space-y-1.5">
                        <Label htmlFor="contact-field-name">
                          Contact Field
                        </Label>
                        <Input
                          id="contact-field-name"
                          type="text"
                          placeholder="e.g. company, firstName, country"
                          value={selectedNode.config.field || ''}
                          onChange={e =>
                            handleUpdateConfig('field', e.target.value)
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Operator</Label>
                        <BuilderSelect
                          value={selectedNode.config.operator || 'equals'}
                          onValueChange={val =>
                            handleUpdateConfig('operator', val)
                          }
                          options={[
                            { value: 'equals', label: 'Equals' },
                            { value: 'not_equals', label: 'Not Equals' },
                            { value: 'contains', label: 'Contains' },
                            { value: 'is_empty', label: 'Is Empty' },
                            { value: 'is_not_empty', label: 'Is Not Empty' },
                          ]}
                        />
                      </div>
                      {selectedNode.config.operator !== 'is_empty' &&
                        selectedNode.config.operator !== 'is_not_empty' && (
                          <div className="space-y-1.5">
                            <Label htmlFor="contact-field-value">
                              Expected Value
                            </Label>
                            <Input
                              id="contact-field-value"
                              type="text"
                              value={selectedNode.config.value || ''}
                              onChange={e =>
                                handleUpdateConfig('value', e.target.value)
                              }
                            />
                          </div>
                        )}
                    </>
                  )}
                </div>
              )}

              {/* Remove Step Button */}
              <div className="pt-4 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() => handleDeleteNode(selectedNode.nodeId)}
                  className="w-full text-destructive-text border-destructive/30 hover:bg-destructive-subtle"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete this Step</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground text-sm">
              <MousePointer className="w-5 h-5 mx-auto mb-2 opacity-60" />
              <span>
                Select any step on the canvas to configure its settings.
              </span>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
