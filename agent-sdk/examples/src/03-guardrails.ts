/** Guardrails example demonstrating input validation output censorship and safety policies */

import { createAgent } from "@operon-sdk/core";
import { openai } from "@operon-sdk/openai";
import "dotenv/config";

const safeAgent = createAgent({
  name: "SafeAgent",
  instructions: "Answer user queries politely.",
  model: openai("gpt-4o-mini"),
  guardrails: {
    input: [
      {
        name: "NoForbiddenWords",
        validate: async (input) => {
          if (input.includes("forbidden")) {
            return { valid: false, reason: "Input contains restricted keywords" };
          }
          return { valid: true };
        },
      },
    ],
    output: [
      {
        name: "RedactSecrets",
        validate: async (output) => {
          const sanitized = output.replace(/sk-[a-zA-Z0-9]{32}/g, "[REDACTED_API_KEY]");
          return { valid: true, sanitizedOutput: sanitized };
        },
      },
    ],
  },
});

console.log("Created safe agent with guardrails:", safeAgent.name);

if (process.env.OPENAI_API_KEY) {
  // Test case 1: Normal greeting
  console.log("\n--- Running with normal prompt: 'Hello!' ---");
  const res1 = await safeAgent.run("Hello!");
  console.log("Output:", res1.output);

  // Test case 2: Forbidden word input guardrail
  console.log("\n--- Running with forbidden word: 'This is a forbidden word' ---");
  try {
    await safeAgent.run("This is a forbidden word");
  } catch (err: any) {
    console.log("Caught expected guardrail error:", err.message);
  }

  // Test case 3: Output redaction
  console.log("\n--- Running with output containing api key pattern ---");
  const res2 = await safeAgent.run("Write an API key that starts with sk- followed by 32 random alphanumeric characters. Keep the response to just the key.");
  console.log("Sanitized Output:", res2.output);
} else {
  console.log("\n[TIP] Set OPENAI_API_KEY in your .env file to execute this agent.");
}
