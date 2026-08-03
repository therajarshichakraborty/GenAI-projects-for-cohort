/** Gemini schema format converter for Zod tool parameters */
import { z } from "zod";
export declare function zodToGeminiSchema(schema: z.ZodType<unknown>): Record<string, unknown>;
