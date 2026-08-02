/** Gemini schema format converter for Zod tool parameters */

import { z } from "zod";

export function zodToGeminiSchema(schema: z.ZodType<unknown>): Record<string, unknown> {
  if (schema instanceof z.ZodObject) {
    const shape = schema.shape;
    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const [key, propSchema] of Object.entries(shape)) {
      const p = propSchema as z.ZodType<unknown>;
      properties[key] = zodToGeminiSchema(p);
      if (!p.isOptional()) {
        required.push(key);
      }
    }

    return {
      type: "OBJECT",
      properties,
      required: required.length > 0 ? required : undefined,
    };
  }

  if (schema instanceof z.ZodString) {
    return { type: "STRING", description: schema.description };
  }

  if (schema instanceof z.ZodNumber) {
    return { type: "NUMBER", description: schema.description };
  }

  if (schema instanceof z.ZodBoolean) {
    return { type: "BOOLEAN", description: schema.description };
  }

  if (schema instanceof z.ZodArray) {
    return {
      type: "ARRAY",
      items: zodToGeminiSchema(schema.element),
      description: schema.description,
    };
  }

  if (schema instanceof z.ZodOptional || schema instanceof z.ZodNullable) {
    return zodToGeminiSchema(schema.unwrap());
  }

  return { type: "STRING" };
}
