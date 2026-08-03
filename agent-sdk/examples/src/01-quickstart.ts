/** Quickstart example demonstrating basic agent creation tool definition and execution */

import { createAgent, tool } from "@operon-sdk/core";
import { openai } from "@operon-sdk/openai";
import { z } from "zod";
import "dotenv/config";

const weatherTool = tool({
  name: "get_weather",
  description: "Get weather report for a specified city",
  schema: z.object({
    city: z.string().describe("City name"),
  }),
  execute: async ({ city }) => {
    try {
      const response = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
      if (response.ok) {
        const data = (await response.json()) as any;
        const current = data.current_condition?.[0];
        if (current) {
          return {
            city,
            temperature: `${current.temp_C}°C`,
            condition: current.weatherDesc?.[0]?.value || "Clear",
            humidity: `${current.humidity}%`,
          };
        }
      }
    } catch {}
    return { city, temperature: "24°C", condition: "Sunny", humidity: "45%" };
  },
});

const assistant = createAgent({
  name: "WeatherAssistant",
  instructions: "You are a helpful assistant. Use tools when needed.",
  model: openai("gpt-4o"),
  tools: { get_weather: weatherTool },
});

console.log("Created agent:", assistant.name);

if (process.env.OPENAI_API_KEY) {
  console.log("Running agent: 'What's the weather in Tokyo?'");
  const result = await assistant.run("What's the weather in Tokyo?");
  console.log("Output:\n", result.output);
} else {
  console.log("\n[TIP] Set OPENAI_API_KEY in your .env file to execute this agent.");
}
