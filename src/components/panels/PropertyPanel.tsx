import { nodeRegistry } from "../../schemas/nodeRegistry";
import { useWorkflowStore } from "../../store/workflowStore";
import type { SchemaField } from "../../types/nodes";

export function PropertyPanel() {
  const selectedNodeId = useWorkflowStore((s) => s.selectedNodeId);
  const nodes = useWorkflowStore((s) => s.nodes);
  const updateNodeConfig = useWorkflowStore((s) => s.updateNodeConfig);
  const removeSelectedNode = useWorkflowStore((s) => s.removeSelectedNode);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  if (!selectedNode) {
    return (
      <div className="property-panel property-panel--empty">
        <div className="property-panel__placeholder">
          <div className="property-panel__placeholder-icon">⬅</div>
          <p>Select a node to configure its properties</p>
        </div>
      </div>
    );
  }

  const registration = nodeRegistry.get(selectedNode.data.registrationType);
  if (!registration) return null;

  const config = selectedNode.data.config;

  function shouldShow(field: SchemaField): boolean {
    if (!field.dependsOn) return true;
    // Simple equality check — extend to support operators if needed
    return config[field.dependsOn.field] === field.dependsOn.value;
  }

  function renderField(field: SchemaField) {
    if (!shouldShow(field)) return null;

    const value = config[field.key];
    const onChange = (val: unknown) =>
      updateNodeConfig(selectedNode!.id, field.key, val);

    switch (field.type) {
      case "string":
        return (
          <input
            type="text"
            className="property-panel__input"
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.description}
          />
        );

      case "number":
        return (
          <input
            type="number"
            className="property-panel__input"
            value={(value as number) ?? ""}
            onChange={(e) => onChange(Number(e.target.value))}
            min={field.min}
            max={field.max}
          />
        );

      case "boolean":
        return (
          <label className="property-panel__toggle">
            <input
              type="checkbox"
              checked={(value as boolean) ?? false}
              onChange={(e) => onChange(e.target.checked)}
            />
            <span className="property-panel__toggle-slider" />
            <span className="property-panel__toggle-label">
              {(value as boolean) ? "Enabled" : "Disabled"}
            </span>
          </label>
        );

      case "enum":
        return (
          <select
            className="property-panel__select"
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">Select...</option>
            {field.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );

      default:
        return (
          <span className="property-panel__unsupported">
            Unsupported type: {field.type}
          </span>
        );
    }
  }

  return (
    <div className="property-panel">
      {/* Node header */}
      <div
        className="property-panel__header"
        style={{ borderLeftColor: registration.color }}
      >
        <div className="property-panel__header-top">
          <h3 className="property-panel__title">{registration.label}</h3>
          <span className="property-panel__tier">{registration.tier}</span>
        </div>
        <p className="property-panel__description">
          {registration.description}
        </p>
        <div className="property-panel__node-id">ID: {selectedNode.id}</div>
      </div>

      {/* Schema-generated fields */}
      <div className="property-panel__fields">
        <div className="property-panel__section-title">Configuration</div>
        {registration.schema.map((field) => {
          if (!shouldShow(field)) return null;
          return (
            <div key={field.key} className="property-panel__field">
              <label className="property-panel__label">
                {field.label}
                {field.required && (
                  <span className="property-panel__required">*</span>
                )}
              </label>
              {field.description && field.type !== "string" && (
                <div className="property-panel__hint">{field.description}</div>
              )}
              {renderField(field)}
            </div>
          );
        })}
      </div>

      {/* I/O contracts */}
      <div className="property-panel__contracts">
        <div className="property-panel__section-title">I/O Contracts</div>
        <div className="property-panel__contract-group">
          <div className="property-panel__contract-label">Inputs</div>
          {registration.inputs.map((p) => (
            <div key={p.id} className="property-panel__contract-item">
              <span className="property-panel__contract-name">{p.label}</span>
              <code className="property-panel__contract-type">
                {p.dataType}
              </code>
            </div>
          ))}
        </div>
        <div className="property-panel__contract-group">
          <div className="property-panel__contract-label">Outputs</div>
          {registration.outputs.map((p) => (
            <div key={p.id} className="property-panel__contract-item">
              <span className="property-panel__contract-name">{p.label}</span>
              <code className="property-panel__contract-type">
                {p.dataType}
              </code>
            </div>
          ))}
        </div>
      </div>

      {/* Composite composition info */}
      {registration.composedOf && (
        <div className="property-panel__composed">
          <div className="property-panel__section-title">Composed Of</div>
          <div className="property-panel__composed-list">
            {registration.composedOf.map((nodeType) => {
              const dep = nodeRegistry.get(nodeType);
              return (
                <span key={nodeType} className="property-panel__composed-chip">
                  {dep?.label ?? nodeType}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Validation errors */}
      {selectedNode.data.validationErrors.length > 0 && (
        <div className="property-panel__errors">
          <div className="property-panel__section-title">Validation Errors</div>
          {selectedNode.data.validationErrors.map((err, i) => (
            <div key={i} className="property-panel__error">
              {err}
            </div>
          ))}
        </div>
      )}

      {/* Delete button */}
      <div className="property-panel__actions">
        <button className="property-panel__delete" onClick={removeSelectedNode}>
          Remove Node
        </button>
      </div>
    </div>
  );
}
