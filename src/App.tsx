import { Analytics } from "@vercel/analytics/react";
import { ReactFlowProvider } from "@xyflow/react";

import { WorkflowCanvas } from "./components/canvas/WorkflowCanvas";
import { PropertyPanel } from "./components/panels/PropertyPanel";
import { Toolbar } from "./components/panels/Toolbar";
import { NodePalette } from "./components/sidebar/NodePalette";

export default function App() {
  return (
    <>
    <ReactFlowProvider>
      <div className="app">
        <Toolbar />
        <div className="app__body">
          <NodePalette />
          <WorkflowCanvas />
          <PropertyPanel />
        </div>
      </div>
    </ReactFlowProvider>
    <Analytics />
    </>
  );
}
