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
export declare function tool<TSchema extends z.ZodType<unknown>, TResult>(options: CreateToolOptions<TSchema, TResult>): AnyTool;
