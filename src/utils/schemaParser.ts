import type { SchemaField } from "../types/nodes";

interface JsonSchemaProperty {
  type?: string;
  description?: string;
  title?: string;
  default?: unknown;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  exclusiveMaximum?: number;
  $ref?: string;
  anyOf?: { type?: string }[];
}

interface JsonSchema {
  properties?: Record<string, JsonSchemaProperty>;
  required?: string[];
  $defs?: Record<string, JsonSchemaProperty>;
}

export function parseConfigSchema(schema: JsonSchema): SchemaField[] {
  if (!schema.properties) return [];

  const required = new Set(schema.required ?? []);
  const fields: SchemaField[] = [];

  for (const [key, prop] of Object.entries(schema.properties)) {
    const field = resolveField(
      key,
      prop,
      schema.$defs ?? {},
      required.has(key),
    );
    if (field) fields.push(field);
  }

  return fields;
}

function resolveField(
  key: string,
  prop: JsonSchemaProperty,
  defs: Record<string, JsonSchemaProperty>,
  isRequired: boolean,
): SchemaField | null {
  // Handle $ref — resolve to the definition
  if (prop.$ref) {
    const refName = prop.$ref.split("/").pop();
    if (!refName) return null;
    const resolved = defs[refName];

    // Merge ref definition with local overrides; clear $ref to prevent infinite recursion
    return resolveField(
      key,
      { ...resolved, ...prop, $ref: undefined },
      defs,
      isRequired,
    );
  }

  // Handle anyOf (Pydantic's Optional pattern)
  if (prop.anyOf) {
    const nonNull = prop.anyOf.find((s) => s.type !== "null");
    if (nonNull) {
      return resolveField(
        key,
        {
          ...nonNull,
          description: prop.description,
          title: prop.title,
          default: prop.default,
        },
        defs,
        isRequired,
      );
    }
  }

  // Enum fields
  if (prop.enum) {
    return {
      key,
      label: formatLabel(prop.title ?? key),
      type: "enum",
      description: prop.description,
      required: isRequired,
      default: prop.default,
      options: prop.enum.map((v) => ({ label: v, value: v })),
    };
  }

  // Primitive types
  const typeMap: Record<string, SchemaField["type"]> = {
    string: "string",
    integer: "number",
    number: "number",
    boolean: "boolean",
    object: "object",
    array: "array",
  };

  const fieldType = typeMap[prop.type ?? ""];

  // If the type is unknown, log a warning for developers but fallback to 'string' for the user
  if (!fieldType && prop.type) {
    console.warn(
      `Unknown schema type "${prop.type}" for field "${key}". Falling back to string input.`,
    );
  }

  return {
    key,
    label: formatLabel(prop.title ?? key),
    type: fieldType,
    description: prop.description,
    required: isRequired,
    default: prop.default,
    min: prop.minimum ?? prop.exclusiveMinimum,
    max: prop.maximum ?? prop.exclusiveMaximum,
  };
}

function formatLabel(title: string): string {
  // "Retry On Failure" is already readable from Pydantic's title
  // "retry_on_failure" needs formatting
  if (title.includes("_")) {
    return title
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }
  return title;
}
