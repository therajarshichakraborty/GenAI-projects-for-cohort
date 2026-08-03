/** Streaming events example demonstrating async event iterator for tool start end text deltas */

import { createAgent } from "@operon-sdk/core";
import { openai } from "@operon-sdk/openai";
import "dotenv/config";

const streamingAgent = createAgent({
  name: "StreamingAgent",
  instructions: "Write a short poem about Bun runtime.",
  model: openai("gpt-4o"),
});

console.log("Created streaming agent instance:", streamingAgent.name);

if (process.env.OPENAI_API_KEY) {
  console.log("Streaming response for poem prompt:");
  for await (const event of streamingAgent.runStream("Write a short poem about Bun runtime.")) {
    if (event.type === "textDelta") {
      process.stdout.write(event.content);
    }
  }
  console.log(); // new line
} else {
  console.log("\n[TIP] Set OPENAI_API_KEY in your .env file to execute this agent.");
}
