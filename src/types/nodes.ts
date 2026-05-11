import { z } from "zod"; // Ensure Zod is imported

/**
 * Core type definitions for the Medicare workflow canvas node system.
 * These types define the three-layer node library architecture
 * and the schema-driven property panel contract.
 */

// ---------------------------------------------------------------------------
// Node tier classification
// ---------------------------------------------------------------------------
export type NodeTier = "primitive" | "composite" | "workflow";

// ---------------------------------------------------------------------------
// Schema field types — drives property panel UI generation
// ---------------------------------------------------------------------------
export type FieldType =
  | "string"
  | "number"
  | "boolean"
  | "enum"
  | "object"
  | "array";

export interface SchemaField {
  key: string;
  label: string;
  type: FieldType;
  description?: string;
  required?: boolean;
  default?: unknown;
  /** For enum fields */
  options?: { label: string; value: string }[];
  /** For conditional visibility */
  dependsOn?: { field: string; value: unknown };
  /** Validation */
  min?: number;
  max?: number;
  pattern?: string;
  /** For object fields — nested schema */
  properties?: SchemaField[];
}

// ---------------------------------------------------------------------------
// Port definitions — typed I/O contracts
// ---------------------------------------------------------------------------
export interface PortDefinition {
  id: string;
  label: string;
  dataType: string;
  /** Whether this port accepts multiple connections */
  multiple?: boolean;
}

// ---------------------------------------------------------------------------
// Node registration entry — everything the canvas needs to render a node
// ---------------------------------------------------------------------------
export interface NodeRegistration {
  /** Unique type identifier, e.g. 'http-request', 'lookup-patient' */
  type: string;
  /** Human-readable display name */
  label: string;
  /** Short description for tooltips / palette */
  description: string;
  /** Which tier this belongs to */
  tier: NodeTier;
  /** Icon identifier */
  icon: string;
  /** Color accent for the node header */
  color: string;
  /** Input ports */
  inputs: PortDefinition[];
  /** Output ports */
  outputs: PortDefinition[];
  /** Schema fields that drive the property panel */
  schema: SchemaField[];
  /** For composites: the internal node IDs that compose it (metadata only) */
  composedOf?: string[];
  /** Zod validator from the codegen pipeline */
  validator: z.ZodTypeAny;
}

// ---------------------------------------------------------------------------
// Runtime node data — what lives on each React Flow node instance
// ---------------------------------------------------------------------------
export interface WorkflowNodeData {
  [key: string]: unknown;
  registrationType: string;
  label: string;
  tier: NodeTier;
  icon: string;
  color?: string;
  config: Record<string, unknown>;
  inputs: PortDefinition[];
  outputs: PortDefinition[];
  /** Validation state */
  isValid: boolean;
  validationErrors: string[];
}

// ---------------------------------------------------------------------------
// Workflow export format — what the canvas emits
// ---------------------------------------------------------------------------
export interface WorkflowConfig {
  id: string;
  name: string;
  version: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  nodes: ExportedNode[];
  edges: ExportedEdge[];
}

export interface ExportedNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  config: Record<string, unknown>;
}

export interface ExportedEdge {
  id: string;
  source: string;
  sourcePort: string;
  target: string;
  targetPort: string;
}
