/** Helper utility converting Zod schemas into JSON Schema representations for OpenAI tools */
import { z } from "zod";
export declare function zodToJsonSchema(schema: z.ZodType<unknown>): Record<string, unknown>;
