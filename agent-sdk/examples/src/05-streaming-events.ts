/** Streaming events example demonstrating async event iterator for tool start end text deltas */

import { createAgent } from "@operon-sdk/core";
import { openai } from "@operon-sdk/openai";

const streamingAgent = createAgent({
  name: "StreamingAgent",
  instructions: "Write a short poem about Bun runtime.",
  model: openai("gpt-4o"),
});

console.log("Created streaming agent instance:", streamingAgent.name);
