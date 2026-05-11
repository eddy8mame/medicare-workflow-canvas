import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "@xyflow/react";
import { create } from "zustand";

import { nodeRegistry } from "../schemas/nodeRegistry";
import type { WorkflowConfig, WorkflowNodeData } from "../types/nodes";

// ---------------------------------------------------------------------------
// Undo/Redo snapshot
// ---------------------------------------------------------------------------
interface Snapshot {
  nodes: Node<WorkflowNodeData>[];
  edges: Edge[];
}

// ---------------------------------------------------------------------------
// Store shape
// ---------------------------------------------------------------------------
interface WorkflowStore {
  // Graph state
  nodes: Node<WorkflowNodeData>[];
  edges: Edge[];

  // Selection
  selectedNodeId: string | null;

  // Undo/redo
  past: Snapshot[];
  future: Snapshot[];

  // Workflow metadata
  workflowName: string;
  workflowVersion: string;

  // Actions — graph mutations
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  addNode: (type: string, position: { x: number; y: number }) => void;
  removeSelectedNode: () => void;

  // Actions — node config
  setSelectedNodeId: (id: string | null) => void;
  updateNodeConfig: (nodeId: string, key: string, value: unknown) => void;

  // Actions — undo/redo
  undo: () => void;
  redo: () => void;
  pushSnapshot: () => void;

  // Actions — export
  exportWorkflow: () => WorkflowConfig;

  // Actions — metadata
  setWorkflowName: (name: string) => void;
}

let nodeIdCounter = 0;
function nextNodeId() {
  return `node-${++nodeIdCounter}`;
}

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  past: [],
  future: [],
  workflowName: "Untitled Workflow",
  workflowVersion: "1.0.0",

  // ---------------------------------------------------------------------------
  // Graph changes (React Flow callbacks)
  // ---------------------------------------------------------------------------
  onNodesChange: (changes) => {
    set({
      nodes: applyNodeChanges(changes, get().nodes) as Node<WorkflowNodeData>[],
    });
  },

  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  onConnect: (connection) => {
    get().pushSnapshot();
    set({ edges: addEdge({ ...connection, animated: true }, get().edges) });
  },

  // ---------------------------------------------------------------------------
  // Add a node from the registry
  // ---------------------------------------------------------------------------
  addNode: (type, position) => {
    const registration = nodeRegistry.get(type);
    if (!registration) return;

    get().pushSnapshot();

    // Build default config from schema
    const config: Record<string, unknown> = {};
    for (const field of registration.schema) {
      if (field.default !== undefined) {
        config[field.key] = field.default;
      }
    }

    const newNode: Node<WorkflowNodeData> = {
      id: nextNodeId(),
      type: "workflowNode",
      position,
      data: {
        registrationType: registration.type,
        label: registration.label,
        tier: registration.tier,
        icon: registration.icon,
        color: registration.color,
        config,
        inputs: registration.inputs,
        outputs: registration.outputs,
        isValid: false,
        validationErrors: [],
      },
    };

    set({ nodes: [...get().nodes, newNode] });
  },

  removeSelectedNode: () => {
    const { selectedNodeId, nodes, edges } = get();
    if (!selectedNodeId) return;
    get().pushSnapshot();
    set({
      nodes: nodes.filter((n) => n.id !== selectedNodeId),
      edges: edges.filter(
        (e) => e.source !== selectedNodeId && e.target !== selectedNodeId,
      ),
      selectedNodeId: null,
    });
  },

  // ---------------------------------------------------------------------------
  // Selection
  // ---------------------------------------------------------------------------
  setSelectedNodeId: (id) => set({ selectedNodeId: id }),

  // ---------------------------------------------------------------------------
  // Update node config (from property panel)
  // ---------------------------------------------------------------------------
  updateNodeConfig: (nodeId, key, value) => {
    get().pushSnapshot();
    set({
      nodes: get().nodes.map((n) => {
        if (n.id !== nodeId) return n;
        const newConfig = { ...n.data.config, [key]: value };

        // Run validation
        const registration = nodeRegistry.get(n.data.registrationType);
        const errors: string[] = [];
        if (registration) {
          for (const field of registration.schema) {
            if (
              field.required &&
              (newConfig[field.key] === undefined ||
                newConfig[field.key] === "")
            ) {
              errors.push(`${field.label} is required`);
            }
            if (field.type === "number" && newConfig[field.key] !== undefined) {
              const num = Number(newConfig[field.key]);
              if (field.min !== undefined && num < field.min)
                errors.push(`${field.label} must be ≥ ${field.min}`);
              if (field.max !== undefined && num > field.max)
                errors.push(`${field.label} must be ≤ ${field.max}`);
            }
          }
        }

        return {
          ...n,
          data: {
            ...n.data,
            config: newConfig,
            isValid: errors.length === 0,
            validationErrors: errors,
          },
        };
      }),
    });
  },

  // ---------------------------------------------------------------------------
  // Undo / Redo
  // ---------------------------------------------------------------------------
  pushSnapshot: () => {
    const { nodes, edges, past } = get();
    set({
      past: [
        ...past.slice(-49),
        { nodes: structuredClone(nodes), edges: structuredClone(edges) },
      ],
      future: [],
    }); // Cap undo stack at 50 snapshots
  },

  undo: () => {
    const { past, nodes, edges } = get();
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    set({
      past: past.slice(0, -1),
      future: [
        { nodes: structuredClone(nodes), edges: structuredClone(edges) },
        ...get().future,
      ],
      nodes: prev.nodes,
      edges: prev.edges,
    });
  },

  redo: () => {
    const { future, nodes, edges } = get();
    if (future.length === 0) return;
    const next = future[0];
    set({
      future: future.slice(1),
      past: [
        ...get().past,
        { nodes: structuredClone(nodes), edges: structuredClone(edges) },
      ],
      nodes: next.nodes,
      edges: next.edges,
    });
  },

  // ---------------------------------------------------------------------------
  // Export — produces the versioned config artifact
  // ---------------------------------------------------------------------------
  exportWorkflow: () => {
    const { nodes, edges, workflowName, workflowVersion } = get();
    const now = new Date().toISOString();
    return {
      id: crypto.randomUUID(),
      name: workflowName,
      version: workflowVersion,
      description: "",
      createdAt: now,
      updatedAt: now,
      nodes: nodes.map((n) => ({
        id: n.id,
        type: n.data.registrationType,
        position: n.position,
        config: n.data.config,
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        sourcePort: e.sourceHandle || "",
        target: e.target,
        targetPort: e.targetHandle || "",
      })),
    };
  },

  setWorkflowName: (name) => set({ workflowName: name }),
}));
