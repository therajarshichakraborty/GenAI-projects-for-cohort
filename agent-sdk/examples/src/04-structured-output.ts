/** Structured output example demonstrating Zod schema validation and automatic JSON repair */

import { createAgent } from "@operon-sdk/core";
import { gemini } from "@operon-sdk/google";
import { z } from "zod";

const SentimentSchema = z.object({
  score: z.number().describe("Score between -1 and 1"),
  label: z.enum(["positive", "negative", "neutral"]),
  keywords: z.array(z.string()),
});

const sentimentAnalyzer = createAgent({
  name: "SentimentAnalyzer",
  instructions: "Analyze the sentiment of the provided text.",
  model: gemini("gemini-2.5-flash"),
  responseSchema: SentimentSchema,
});

console.log("Created structured output agent with schema validation");
