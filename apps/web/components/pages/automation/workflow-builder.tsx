"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
} from "lucide-react";
import type {
  WorkflowDetailResponse,
  WorkflowNodeDto,
  WorkflowEdgeDto,
  WorkflowNodeType,
} from "@repo/validation";
import { saveWorkflowGraph, publishWorkflow } from "@/lib/actions/automation";

interface WorkflowBuilderProps {
  workflow: WorkflowDetailResponse;
}

const PALETTE_ITEMS: {
  type: WorkflowNodeType;
  subType: string;
  name: string;
  category: "TRIGGER" | "ACTION" | "CONDITION" | "DELAY";
  description: string;
  defaultConfig: Record<string, any>;
}[] = [
  // Triggers
  {
    type: "TRIGGER",
    subType: "CONTACT_ADDED",
    name: "Contact Created",
    category: "TRIGGER",
    description: "Fires when a new contact is added",
    defaultConfig: {},
  },
  {
    type: "TRIGGER",
    subType: "TAG_ADDED",
    name: "Tag Added",
    category: "TRIGGER",
    description: "Fires when a specific tag is attached to a contact",
    defaultConfig: { tagId: "" },
  },
  {
    type: "TRIGGER",
    subType: "LIST_JOINED",
    name: "List Joined",
    category: "TRIGGER",
    description: "Fires when a contact joins a specific list",
    defaultConfig: { listId: "" },
  },
  {
    type: "TRIGGER",
    subType: "CAMPAIGN_COMPLETED",
    name: "Campaign Completed",
    category: "TRIGGER",
    description: "Fires when a broadcast campaign completes delivery",
    defaultConfig: { campaignId: "" },
  },

  // Actions
  {
    type: "ACTION",
    subType: "SEND_CAMPAIGN",
    name: "Send Email Campaign",
    category: "ACTION",
    description: "Dispatches an email template or campaign to contact",
    defaultConfig: { campaignId: "", templateId: "" },
  },
  {
    type: "ACTION",
    subType: "ADD_TAG",
    name: "Add Tag",
    category: "ACTION",
    description: "Applies a tag to the contact profile",
    defaultConfig: { tagId: "", tagName: "VIP" },
  },
  {
    type: "ACTION",
    subType: "REMOVE_TAG",
    name: "Remove Tag",
    category: "ACTION",
    description: "Removes a tag from the contact profile",
    defaultConfig: { tagId: "" },
  },
  {
    type: "ACTION",
    subType: "ADD_TO_LIST",
    name: "Add to List",
    category: "ACTION",
    description: "Subscribes contact to an audience list",
    defaultConfig: { listId: "" },
  },

  // Conditions
  {
    type: "CONDITION",
    subType: "HAS_TAG",
    name: "Has TagT?",
    category: "CONDITION",
    description: "Check if contact possesses a specific tag",
    defaultConfig: { tagId: "" },
  },
  {
    type: "CONDITION",
    subType: "IN_LIST",
    name: "In List?",
    category: "CONDITION",
    description: "Check if contact belongs to a specific list",
    defaultConfig: { listId: "" },
  },
  {
    type: "CONDITION",
    subType: "EMAIL_OPENED",
    name: "Opened Email?",
    category: "CONDITION",
    description: "Check if contact opened previous campaign email",
    defaultConfig: { campaignId: "" },
  },

  // Delays
  {
    type: "DELAY",
    subType: "WAIT_DURATION",
    name: "Wait Duration",
    category: "DELAY",
    description: "Pause progression for minutes, hours, or days",
    defaultConfig: { duration: 2, unit: "DAYS" },
  },
];

export function WorkflowBuilder({ workflow }: WorkflowBuilderProps) {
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
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [connectingSourceId, setConnectingSourceId] = useState<string | null>(
    null,
  );
  const [connectingHandle, setConnectingHandle] = useState<string | undefined>(
    undefined,
  );
  const [zoomLevel, setZoomLevel] = useState(1);

  const selectedNode = nodes.find((n) => n.nodeId === selectedNodeId);

  // Auto layout initial positions if all 0
  useEffect(() => {
    if (
      nodes.length > 0 &&
      nodes.every((n) => n.positionX === 0 && n.positionY === 0)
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

    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(newNodeId);

    // If there is an active connecting source, automatically connect
    if (connectingSourceId) {
      const newEdgeId = `edge_${connectingSourceId}_${newNodeId}`;
      setEdges((prev) => [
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
      (e) =>
        e.sourceNodeId === connectingSourceId &&
        e.targetNodeId === targetNodeId &&
        e.sourceHandle === connectingHandle,
    );

    if (!existing) {
      const edgeId = `edge_${connectingSourceId}_${targetNodeId}_${Date.now()}`;
      setEdges((prev) => [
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
    setNodes((prev) => prev.filter((n) => n.nodeId !== nodeId));
    setEdges((prev) =>
      prev.filter(
        (e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId,
      ),
    );
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
    }
  };

  // Delete edge
  const handleDeleteEdge = (edgeId: string) => {
    setEdges((prev) => prev.filter((e) => e.edgeId !== edgeId));
  };

  // Update selected node config
  const handleUpdateConfig = (key: string, value: any) => {
    if (!selectedNodeId) return;
    setNodes((prev) =>
      prev.map((n) => {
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
    setNodes((prev) =>
      prev.map((n) => (n.nodeId === selectedNodeId ? { ...n, name } : n)),
    );
  };

  // Validate Graph
  const validateGraph = (): { isValid: boolean; error?: string } => {
    const triggerNodes = nodes.filter((n) => n.type === "TRIGGER");
    if (triggerNodes.length === 0) {
      return {
        isValid: false,
        error: "Workflow must have at least one Trigger node.",
      };
    }
    if (nodes.length < 2) {
      return {
        isValid: false,
        error: "Add at least one Action or Condition node.",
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
      setStatusMessage({ type: "success", text: "Draft saved successfully." });
      setTimeout(() => setStatusMessage(null), 3000);
    } else {
      setStatusMessage({
        type: "error",
        text: res.error || "Failed to save draft.",
      });
    }
  };

  // Publish & Activate Workflow
  const handlePublish = async () => {
    const validation = validateGraph();
    if (!validation.isValid) {
      setStatusMessage({
        type: "error",
        text: validation.error || "Validation failed.",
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
        type: "success",
        text: "Workflow published & activated!",
      });
      router.refresh();
      setTimeout(() => {
        router.push(`/automation/${workflow.id}`);
      }, 1200);
    } else {
      setStatusMessage({
        type: "error",
        text: res.error || "Failed to publish workflow.",
      });
    }
  };

  const getNodeColor = (type: WorkflowNodeType) => {
    switch (type) {
      case "TRIGGER":
        return "border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500";
      case "ACTION":
        return "border-blue-500/40 bg-blue-500/5 hover:border-blue-500";
      case "CONDITION":
        return "border-amber-500/40 bg-amber-500/5 hover:border-amber-500";
      case "DELAY":
        return "border-purple-500/40 bg-purple-500/5 hover:border-purple-500";
      default:
        return "border-border bg-card";
    }
  };

  const getNodeIcon = (type: WorkflowNodeType, subType: string) => {
    switch (type) {
      case "TRIGGER":
        return <Zap className="w-4 h-4 text-emerald-500" />;
      case "ACTION":
        if (subType.includes("CAMPAIGN"))
          return <Mail className="w-4 h-4 text-blue-500" />;
        if (subType.includes("TAG"))
          return <Tag className="w-4 h-4 text-blue-500" />;
        return <List className="w-4 h-4 text-blue-500" />;
      case "CONDITION":
        return <GitBranch className="w-4 h-4 text-amber-500" />;
      case "DELAY":
        return <Clock className="w-4 h-4 text-purple-500" />;
      default:
        return <Workflow className="w-4 h-4" />;
    }
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-background overflow-hidden select-none">
      {/* Top Builder Navigation & Toolbar */}
      <header className="h-14 border-b border-border/60 bg-card px-4 flex items-center justify-between shrink-0 z-20">
        <div className="flex items-center gap-3">
          <Link
            href={`/automation/${workflow.id}`}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-foreground truncate max-w-xs sm:max-w-md">
                {workflow.name}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                v{workflow.currentVersion}
              </span>
            </div>
          </div>
        </div>

        {/* Action Status Notifications */}
        {statusMessage && (
          <div
            className={`px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1.5 animate-in fade-in zoom-in-95 ${
              statusMessage.type === "success"
                ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                : "bg-destructive/10 text-destructive border border-destructive/20"
            }`}
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSaveDraft}
            disabled={isSaving || isPublishing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-foreground bg-card border border-border hover:bg-muted rounded-xl transition-all shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? "Saving..." : "Save Draft"}</span>
          </button>

          <button
            onClick={handlePublish}
            disabled={isPublishing || isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold text-primary-foreground bg-primary hover:bg-primary/90 rounded-xl transition-all shadow-sm"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{isPublishing ? "Publishing..." : "Publish & Activate"}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace (Sidebar Palette + Visual Canvas + Property Drawer) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Node Palette */}
        <aside className="w-64 border-r border-border/60 bg-card flex flex-col shrink-0 z-10 overflow-y-auto">
          <div className="p-3 border-b border-border/40">
            <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Add Steps
            </span>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Click to add node to workflow
            </p>
          </div>

          <div className="p-3 space-y-4">
            {/* Triggers */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-emerald-500 uppercase tracking-wider flex items-center gap-1">
                <Zap className="w-3 h-3" /> Triggers
              </span>
              <div className="space-y-1">
                {PALETTE_ITEMS.filter((p) => p.category === "TRIGGER").map(
                  (item) => (
                    <button
                      key={item.subType}
                      onClick={() => handleAddNode(item)}
                      className="w-full p-2 rounded-xl text-left bg-muted/30 hover:bg-emerald-500/10 border border-transparent hover:border-emerald-500/30 transition-all flex items-center gap-2 group"
                    >
                      <span className="p-1 rounded-lg bg-emerald-500/10 text-emerald-500 group-hover:scale-105 transition-transform">
                        {getNodeIcon(item.type, item.subType)}
                      </span>
                      <div className="overflow-hidden">
                        <div className="text-sm font-semibold text-foreground truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">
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
              <span className="text-[11px] font-semibold text-blue-500 uppercase tracking-wider flex items-center gap-1">
                <Mail className="w-3 h-3" /> Actions
              </span>
              <div className="space-y-1">
                {PALETTE_ITEMS.filter((p) => p.category === "ACTION").map(
                  (item) => (
                    <button
                      key={item.subType}
                      onClick={() => handleAddNode(item)}
                      className="w-full p-2 rounded-xl text-left bg-muted/30 hover:bg-blue-500/10 border border-transparent hover:border-blue-500/30 transition-all flex items-center gap-2 group"
                    >
                      <span className="p-1 rounded-lg bg-blue-500/10 text-blue-500 group-hover:scale-105 transition-transform">
                        {getNodeIcon(item.type, item.subType)}
                      </span>
                      <div className="overflow-hidden">
                        <div className="text-sm font-semibold text-foreground truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">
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
              <span className="text-[11px] font-semibold text-amber-500 uppercase tracking-wider flex items-center gap-1">
                <GitBranch className="w-3 h-3" /> Conditions
              </span>
              <div className="space-y-1">
                {PALETTE_ITEMS.filter((p) => p.category === "CONDITION").map(
                  (item) => (
                    <button
                      key={item.subType}
                      onClick={() => handleAddNode(item)}
                      className="w-full p-2 rounded-xl text-left bg-muted/30 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 transition-all flex items-center gap-2 group"
                    >
                      <span className="p-1 rounded-lg bg-amber-500/10 text-amber-500 group-hover:scale-105 transition-transform">
                        {getNodeIcon(item.type, item.subType)}
                      </span>
                      <div className="overflow-hidden">
                        <div className="text-sm font-semibold text-foreground truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">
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
              <span className="text-[11px] font-semibold text-purple-500 uppercase tracking-wider flex items-center gap-1">
                <Clock className="w-3 h-3" /> Delays & Timing
              </span>
              <div className="space-y-1">
                {PALETTE_ITEMS.filter((p) => p.category === "DELAY").map(
                  (item) => (
                    <button
                      key={item.subType}
                      onClick={() => handleAddNode(item)}
                      className="w-full p-2 rounded-xl text-left bg-muted/30 hover:bg-purple-500/10 border border-transparent hover:border-purple-500/30 transition-all flex items-center gap-2 group"
                    >
                      <span className="p-1 rounded-lg bg-purple-500/10 text-purple-500 group-hover:scale-105 transition-transform">
                        {getNodeIcon(item.type, item.subType)}
                      </span>
                      <div className="overflow-hidden">
                        <div className="text-sm font-semibold text-foreground truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">
                          {item.description}
                        </div>
                      </div>
                    </button>
                  ),
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Center Visual Canvas */}
        <main className="flex-1 bg-muted/15 relative overflow-auto p-8 flex flex-col items-center">
          {/* Canvas Background Grid */}
          <div
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(circle, #888 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />

          {/* Canvas Zoom Controls */}
          <div className="absolute bottom-6 left-6 z-10 flex items-center gap-1 p-1 bg-card/90 backdrop-blur-sm border border-border rounded-xl shadow-md">
            <button
              onClick={() => setZoomLevel((z) => Math.max(0.6, z - 0.1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-2 text-sm font-mono font-medium">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(1.4, z + 0.1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* Node Flow Representation */}
          <div
            className="relative min-w-[500px] flex flex-col items-center space-y-8 py-8 transition-transform origin-top"
            style={{ transform: `scale(${zoomLevel})` }}
          >
            {nodes.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-border rounded-2xl bg-card/60">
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
                      className={`w-72 p-4 rounded-2xl border-2 shadow-sm transition-all cursor-pointer relative bg-card ${getNodeColor(
                        node.type,
                      )} ${
                        isSelected
                          ? "ring-4 ring-primary/20 border-primary scale-[1.02]"
                          : ""
                      } ${isConnectingSource ? "ring-4 ring-amber-500/20 border-amber-500" : ""}`}
                    >
                      {/* Node Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-xl bg-background/80 shadow-xs">
                            {getNodeIcon(node.type, node.subType)}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            {node.type}
                          </span>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteNode(node.nodeId);
                          }}
                          className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Node Title */}
                      <div className="mt-2 text-base font-bold text-foreground line-clamp-1">
                        {node.name}
                      </div>

                      {/* Node Config Summary */}
                      <div className="mt-1 text-sm text-muted-foreground">
                        {node.type === "DELAY" && (
                          <span>
                            Wait {node.config.duration || 1}{" "}
                            {node.config.unit || "DAYS"}
                          </span>
                        )}
                        {node.type === "TRIGGER" && (
                          <span>When event fires: {node.subType}</span>
                        )}
                        {node.type === "ACTION" && (
                          <span>{node.subType.replace("_", " ")}</span>
                        )}
                        {node.type === "CONDITION" && (
                          <span>Check: {node.subType.replace("_", " ")}</span>
                        )}
                      </div>

                      {/* Connection Handles */}
                      {node.type === "CONDITION" ? (
                        <div className="mt-3 pt-2 border-t border-border/40 flex items-center justify-between gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartConnect(node.nodeId, "yes");
                            }}
                            className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/30 flex items-center gap-1"
                          >
                            <span>YES Branch</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartConnect(node.nodeId, "no");
                            }}
                            className="px-2 py-0.5 rounded text-[10px] font-bold bg-destructive/15 text-destructive hover:bg-destructive/30 flex items-center gap-1"
                          >
                            <span>NO Branch</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="mt-2 flex justify-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartConnect(node.nodeId);
                            }}
                            className="p-1 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all shadow-xs"
                            title="Connect to next step"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Step Connector Line to Next Item */}
                    {index < nodes.length - 1 && (
                      <div className="h-8 w-0.5 bg-border/80 my-1 relative flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </main>

        {/* Right Property Inspector Drawer */}
        <aside className="w-80 border-l border-border/60 bg-card flex flex-col shrink-0 z-10 overflow-y-auto">
          <div className="p-3 border-b border-border/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Step Properties
              </span>
            </div>
          </div>

          {selectedNode ? (
            <div className="p-4 space-y-5">
              {/* Step Name */}
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">
                  Step Name
                </label>
                <input
                  type="text"
                  value={selectedNode.name}
                  onChange={(e) => handleUpdateName(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Step Type Info */}
              <div className="p-3 rounded-xl bg-muted/30 border border-border/50 space-y-1">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase">
                  Node Type
                </div>
                <div className="text-sm font-bold text-foreground">
                  {selectedNode.type} &mdash; {selectedNode.subType}
                </div>
              </div>

              {/* Dynamic Property Form */}
              {selectedNode.type === "DELAY" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-foreground">
                      Wait Duration
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={selectedNode.config.duration || 1}
                      onChange={(e) =>
                        handleUpdateConfig("duration", Number(e.target.value))
                      }
                      className="w-full px-3 py-1.5 text-sm bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-foreground">
                      Time Unit
                    </label>
                    <select
                      value={selectedNode.config.unit || "DAYS"}
                      onChange={(e) =>
                        handleUpdateConfig("unit", e.target.value)
                      }
                      className="w-full px-3 py-1.5 text-sm bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="MINUTES">Minutes</option>
                      <option value="HOURS">Hours</option>
                      <option value="DAYS">Days</option>
                    </select>
                  </div>
                </div>
              )}

              {selectedNode.type === "ACTION" &&
                selectedNode.subType === "ADD_TAG" && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-foreground">
                      Tag Name or ID
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. VIP Customer"
                      value={
                        selectedNode.config.tagName ||
                        selectedNode.config.tagId ||
                        ""
                      }
                      onChange={(e) =>
                        handleUpdateConfig("tagName", e.target.value)
                      }
                      className="w-full px-3 py-1.5 text-sm bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                )}

              {selectedNode.type === "ACTION" &&
                selectedNode.subType === "SEND_CAMPAIGN" && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-foreground">
                      Campaign / Template ID
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. cmp_welcome_01"
                      value={selectedNode.config.campaignId || ""}
                      onChange={(e) =>
                        handleUpdateConfig("campaignId", e.target.value)
                      }
                      className="w-full px-3 py-1.5 text-sm bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                )}

              {selectedNode.type === "CONDITION" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-foreground">
                    Target Condition ID / Key
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. tagId or listId"
                    value={
                      selectedNode.config.tagId ||
                      selectedNode.config.listId ||
                      ""
                    }
                    onChange={(e) =>
                      handleUpdateConfig("tagId", e.target.value)
                    }
                    className="w-full px-3 py-1.5 text-sm bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}

              {/* Remove Step Button */}
              <div className="pt-4 border-t border-border/40">
                <button
                  onClick={() => handleDeleteNode(selectedNode.nodeId)}
                  className="w-full py-2 px-3 text-sm font-semibold text-destructive hover:bg-destructive/10 border border-destructive/20 rounded-xl transition-all flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete this Step</span>
                </button>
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
