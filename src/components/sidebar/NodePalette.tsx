import { type DragEvent, useState } from "react";

import { getNodesByTier } from "../../schemas/nodeRegistry";
import type { NodeRegistration, NodeTier } from "../../types/nodes";
import { NodeIcon } from "../canvas/NodeIcon";

const tierMeta: Record<NodeTier, { label: string; description: string }> = {
  primitive: { label: "Primitives", description: "Atomic operations" },
  composite: { label: "Composites", description: "Combined operations" },
  workflow: { label: "Workflows", description: "Full processes" },
};

const tierOrder: NodeTier[] = ["primitive", "composite", "workflow"];

export function NodePalette() {
  const grouped = getNodesByTier();
  const [expandedTiers, setExpandedTiers] = useState<Set<NodeTier>>(
    new Set(["primitive", "composite", "workflow"]),
  );
  const [search, setSearch] = useState("");

  function toggleTier(tier: NodeTier) {
    setExpandedTiers((prev) => {
      const next = new Set(prev);
      if (next.has(tier)) next.delete(tier);
      else next.add(tier);
      return next;
    });
  }

  function onDragStart(e: DragEvent, nodeType: string) {
    e.dataTransfer.setData("application/reactflow-nodetype", nodeType);
    e.dataTransfer.effectAllowed = "move";
  }

  function filterNodes(nodes: NodeRegistration[]) {
    if (!search.trim()) return nodes;
    const q = search.toLowerCase();
    return nodes.filter(
      (n) =>
        n.label.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q),
    );
  }

  return (
    <div className="node-palette">
      <div className="node-palette__header">
        <h2 className="node-palette__title">Node Library</h2>
        <div className="node-palette__subtitle">Drag nodes onto the canvas</div>
      </div>

      <div className="node-palette__search">
        <input
          type="text"
          placeholder="Search nodes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="node-palette__search-input"
        />
      </div>

      <div className="node-palette__tiers">
        {tierOrder.map((tier) => {
          const nodes = filterNodes(grouped[tier]);
          const meta = tierMeta[tier];
          const isExpanded = expandedTiers.has(tier);

          return (
            <div key={tier} className="node-palette__tier">
              <button
                className="node-palette__tier-header"
                onClick={() => toggleTier(tier)}
              >
                <span className="node-palette__tier-arrow">
                  {isExpanded ? "▼" : "▶"}
                </span>
                <span className="node-palette__tier-label">{meta.label}</span>
                <span className="node-palette__tier-count">{nodes.length}</span>
              </button>

              {isExpanded && (
                <div className="node-palette__tier-nodes">
                  {nodes.length === 0 && (
                    <div className="node-palette__empty">No matching nodes</div>
                  )}
                  {nodes.map((reg) => (
                    <div
                      key={reg.type}
                      className="node-palette__item"
                      draggable
                      onDragStart={(e) => onDragStart(e, reg.type)}
                    >
                      <div
                        className="node-palette__item-icon"
                        style={{ color: reg.color }}
                      >
                        <NodeIcon name={reg.icon} size={18} color={reg.color} />
                      </div>
                      <div className="node-palette__item-info">
                        <div className="node-palette__item-name">
                          {reg.label}
                        </div>
                        <div className="node-palette__item-desc">
                          {reg.description}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
