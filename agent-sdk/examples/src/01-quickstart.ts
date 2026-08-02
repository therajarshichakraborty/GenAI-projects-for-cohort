/** Quickstart example demonstrating basic agent creation tool definition and execution */

import { createAgent, tool } from "@operon-sdk/core";
import { openai } from "@operon-sdk/openai";
import { z } from "zod";

const weatherTool = tool({
  name: "get_weather",
  description: "Get weather report for a specified city",
  schema: z.object({
    city: z.string().describe("City name"),
  }),
  execute: async ({ city }) => {
    return { city, temperature: "24C", condition: "Sunny", humidity: "45%" };
  },
});

const assistant = createAgent({
  name: "WeatherAssistant",
  instructions: "You are a helpful assistant. Use tools when needed.",
  model: openai("gpt-4o"),
  tools: { get_weather: weatherTool },
});

console.log("Created agent:", assistant.name);
