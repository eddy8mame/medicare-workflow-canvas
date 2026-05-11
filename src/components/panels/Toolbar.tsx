import { useState } from "react";

import { useWorkflowStore } from "../../store/workflowStore";

export function Toolbar() {
  const undo = useWorkflowStore((s) => s.undo);
  const redo = useWorkflowStore((s) => s.redo);
  const past = useWorkflowStore((s) => s.past);
  const future = useWorkflowStore((s) => s.future);
  const exportWorkflow = useWorkflowStore((s) => s.exportWorkflow);
  const workflowName = useWorkflowStore((s) => s.workflowName);
  const setWorkflowName = useWorkflowStore((s) => s.setWorkflowName);
  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);

  const [showExport, setShowExport] = useState(false);
  const [exportData, setExportData] = useState("");

  function handleExport() {
    const config = exportWorkflow();
    setExportData(JSON.stringify(config, null, 2));
    setShowExport(true);
  }

  function handleCopy() {
    navigator.clipboard.writeText(exportData);
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar__left">
          <input
            type="text"
            className="toolbar__name-input"
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
          />
          <span className="toolbar__stats">
            {nodes.length} nodes · {edges.length} edges
          </span>
        </div>

        <div className="toolbar__center">
          <button
            className="toolbar__btn"
            onClick={undo}
            disabled={past.length === 0}
            title="Undo (Ctrl+Z)"
          >
            ↩ Undo
          </button>
          <button
            className="toolbar__btn"
            onClick={redo}
            disabled={future.length === 0}
            title="Redo (Ctrl+Shift+Z)"
          >
            ↪ Redo
          </button>
        </div>

        <div className="toolbar__right">
          <button
            className="toolbar__btn toolbar__btn--primary"
            onClick={handleExport}
          >
            Export Config
          </button>
        </div>
      </div>

      {/* Export modal */}
      {showExport && (
        <div
          className="export-modal__overlay"
          onClick={() => setShowExport(false)}
        >
          <div className="export-modal" onClick={(e) => e.stopPropagation()}>
            <div className="export-modal__header">
              <h3>Workflow Config (JSON)</h3>
              <button
                className="export-modal__close"
                onClick={() => setShowExport(false)}
              >
                ×
              </button>
            </div>
            <div className="export-modal__description">
              This is the versioned config artifact the canvas emits. In the
              production system, this would be committed to Git and consumed by
              Temporal workers.
            </div>
            <pre className="export-modal__code">{exportData}</pre>
            <div className="export-modal__actions">
              <button className="toolbar__btn" onClick={handleCopy}>
                Copy to Clipboard
              </button>
              <button
                className="toolbar__btn"
                onClick={() => setShowExport(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
