# Medicare Workflow Canvas

A React Flow workflow authoring surface for Medicare claims processing. Nodes, schemas, and validation are driven by a Pydantic → Zod codegen pipeline, published as a versioned NPM package from the backend.

## Architecture

The frontend has no hardcoded node definitions. The entire node library — configuration schemas, port contracts, presentation metadata, and Zod validators — is consumed from `@eddy8mame/workflow-schemas`, a package generated from Python/Pydantic models in the [backend API](https://github.com/eddy8mame/wmedicare-workflow-api).

Adding a new node type requires no frontend code changes. Define a Pydantic model, add it to the backend registry, run the export script, and republish the package.

### Pipeline
Pydantic model → JSON Schema → TypeScript types + Zod schemas → NPM package → Frontend registry

### Node Library (Three-Tier)

**Primitives** — atomic operations: HTTP Request, Conditional Branch, Data Transform, Auth Token

**Composites** — encapsulated sub-flows: Lookup Patient, Verify Eligibility, Validate Claim Codes

**Workflows** — end-to-end orchestrations: Process Claim

## Features

- Schema-driven property panel generated from backend models
- Drag-and-drop node palette organized by tier
- Typed I/O port connections
- Undo/redo with snapshot history
- Workflow export as versioned JSON config
- Zod runtime validation attached per node type

## Stack

React, TypeScript, React Flow, Zustand, Vite

## Development

```bash
npm install
npm run dev
```

Requires a `.npmrc` configured for `@eddy8mame` GitHub Packages scope.