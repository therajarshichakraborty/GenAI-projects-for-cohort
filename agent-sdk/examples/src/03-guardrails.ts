/** Guardrails example demonstrating input validation output censorship and safety policies */

import { createAgent } from "@operon-sdk/core";
import { openai } from "@operon-sdk/openai";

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
