/** Structured output example demonstrating Zod schema validation and automatic JSON repair */

import { createAgent } from "@operon-sdk/core";
import { gemini } from "@operon-sdk/google";
import { z } from "zod";
import "dotenv/config";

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

if (process.env.GEMINI_API_KEY) {
  console.log("Running sentiment analyzer: 'I absolutely love this new framework, it is so fast and clean!'");
  const result = await sentimentAnalyzer.run("I absolutely love this new framework, it is so fast and clean!");
  console.log("Output (validated JSON object):", result.output);
  console.log("Score:", result.output.score);
  console.log("Label:", result.output.label);
  console.log("Keywords:", result.output.keywords);
} else {
  console.log("\n[TIP] Set GEMINI_API_KEY in your .env file to execute this agent.");
}
