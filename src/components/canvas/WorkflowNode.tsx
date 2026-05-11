import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { WorkflowNodeData } from '../../types/nodes';
import { useWorkflowStore } from '../../store/workflowStore';
import { NodeIcon } from './NodeIcon';

function WorkflowNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as WorkflowNodeData;
  const setSelectedNodeId = useWorkflowStore((s) => s.setSelectedNodeId);

  const tierBadge = {
    primitive: { label: 'PRM', bg: '#374151' },
    composite: { label: 'CMP', bg: '#1E3A5F' },
    workflow: { label: 'WFL', bg: '#3B1F5E' },
  }[nodeData.tier];

  return (
    <div
      onClick={() => setSelectedNodeId(id)}
      className="workflow-node"
      style={{
        borderColor: selected ? nodeData.color : 'var(--node-border)',
        boxShadow: selected ? `0 0 0 2px ${nodeData.color}40` : undefined,
      }}
    >
      {/* Input handles */}
      {nodeData.inputs.map((port, i) => (
        <Handle
          key={port.id}
          type="target"
          position={Position.Left}
          id={port.id}
          style={{
            top: `${((i + 1) / (nodeData.inputs.length + 1)) * 100}%`,
            background: nodeData.color,
          }}
          title={`${port.label} (${port.dataType})`}
        />
      ))}

      {/* Header */}
      <div className="workflow-node__header" style={{ background: nodeData.color }}>
        <NodeIcon name={nodeData.icon} size={14} />
        <span className="workflow-node__label">{nodeData.label}</span>
        <span className="workflow-node__tier" style={{ background: tierBadge.bg }}>
          {tierBadge.label}
        </span>
      </div>

      {/* Body */}
      <div className="workflow-node__body">
        <div className="workflow-node__ports">
          <div className="workflow-node__port-col">
            {nodeData.inputs.map((port) => (
              <div key={port.id} className="workflow-node__port-label workflow-node__port-label--in">
                <span className="workflow-node__port-type">{port.dataType}</span>
                {port.label}
              </div>
            ))}
          </div>
          <div className="workflow-node__port-col workflow-node__port-col--right">
            {nodeData.outputs.map((port) => (
              <div key={port.id} className="workflow-node__port-label workflow-node__port-label--out">
                {port.label}
                <span className="workflow-node__port-type">{port.dataType}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Validation indicator */}
        {nodeData.validationErrors.length > 0 && (
          <div className="workflow-node__validation">
            ⚠ {nodeData.validationErrors.length} issue{nodeData.validationErrors.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {/* Output handles */}
      {nodeData.outputs.map((port, i) => (
        <Handle
          key={port.id}
          type="source"
          position={Position.Right}
          id={port.id}
          style={{
            top: `${((i + 1) / (nodeData.outputs.length + 1)) * 100}%`,
            background: nodeData.color,
          }}
          title={`${port.label} (${port.dataType})`}
        />
      ))}
    </div>
  );
}

export const WorkflowNode = memo(WorkflowNodeComponent);
