/** Tool definition builder with schema validation and async execution handling */

import { z } from "zod";
import { AnyTool, ToolContext } from "./types.js";

export interface CreateToolOptions<TSchema extends z.ZodType<unknown>, TResult> {
  name: string;
  description: string;
  schema: TSchema;
  approvalRequired?: boolean;
  execute: (input: z.infer<TSchema>, context?: ToolContext) => Promise<TResult> | TResult;
}

export function tool<TSchema extends z.ZodType<unknown>, TResult>(
  options: CreateToolOptions<TSchema, TResult>
): AnyTool {
  return {
    name: options.name,
    description: options.description,
    schema: options.schema,
    approvalRequired: options.approvalRequired ?? false,
    execute: async (rawInput: unknown, context?: ToolContext): Promise<unknown> => {
      const parsedInput = options.schema.parse(rawInput);
      return await options.execute(parsedInput, context);
    },
  };
}
