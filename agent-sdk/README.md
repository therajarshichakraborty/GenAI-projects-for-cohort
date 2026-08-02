# Operon-SDK

> **The Deterministic, Provider-Agnostic AI Agent Framework for Bun & TypeScript**

[![Bun](https://img.shields.io/badge/Runtime-Bun-black?logo=bun)](https://bun.sh)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue?logo=typescript)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Operon-SDK** is an open-source, production-ready AI Agent SDK written from scratch in raw TypeScript for the Bun runtime. Inspired by genetic operons (coordinated functional units), Operon-SDK gives developers full control over agent execution loops, multi-agent handoffs, guardrails, state persistence, structured output auto-repair, and OpenTelemetry tracing.

---

## Y-Combinator Style Startup Pitch

### 🚀 Company: Operon AI

#### 1. Target User
Engineers, AI architects, and tech leads building production multi-agent systems and automated workflows in enterprise environments.

#### 2. Problem
Existing agent frameworks (LangChain, AutoGen, CrewAI) are massive abstractions. They suffer from:
- Non-deterministic execution loops that get stuck in unpredictable cycles.
- Weak multi-agent handoff controls leading to infinite delegation loops.
- Lack of built-in input/output/tool safety guardrails.
- Heavy runtime overhead and slow Node.js startup times.

#### 3. Solution
**Operon-SDK** is a high-performance, Bun-native agent runtime built with explicit control flow, typed handoffs, built-in safety guardrails, zero unnecessary dependencies, and native SQLite state persistence.

#### 4. Key Differentiators
- **Explicit Execution Loop**: Zero hidden magic or black-box state mutations.
- **Provider Choice**: Dedicated adapters for **OpenAI** (`gpt-4o`) and **Google Gemini** (`gemini-2.5-flash`).
- **Handoff Safety**: Built-in cycle detection preventing agent delegation loops.
- **Auto-Repair Structured Output**: Automatically catches Zod schema validation errors and instructs the LLM to fix output.
- **Bun Native**: Built to leverage Bun's native speed and `bun:sqlite` engine.

---

## Package Map

| Package | Description |
| :--- | :--- |
| **`@operon-sdk/core`** | Agent runtime, loop engine, tool runner, guardrails, memory interfaces, event emitters, errors |
| **`@operon-sdk/openai`** | OpenAI provider adapter (`openai("gpt-4o")`) |
| **`@operon-sdk/google`** | Google Gemini provider adapter (`gemini("gemini-2.5-flash")`) |
| **`@operon-sdk/memory`** | Storage implementations (`InMemory`, `FileMemory`, `SqliteMemory`, `FileSessionStore`, `SqliteSessionStore`) |
| **`@operon-sdk/otel`** | OpenTelemetry OTLP trace exporter (`traceToOtlp`, `exportTraceToOtlpHttp`) |

---

## 5-Minute Quickstart

### 1. Installation

```bash
bun add @operon-sdk/core @operon-sdk/openai zod
```

### 2. Code Example

```ts
import { createAgent, tool } from "@operon-sdk/core";
import { openai } from "@operon-sdk/openai";
import { z } from "zod";

const weatherTool = tool({
  name: "get_weather",
  description: "Get weather report for a city",
  schema: z.object({ city: z.string() }),
  execute: async ({ city }) => ({ city, temp: "24C", condition: "Sunny" }),
});

const assistant = createAgent({
  name: "WeatherAgent",
  instructions: "You are a helpful assistant. Use tools when appropriate.",
  model: openai("gpt-4o"),
  tools: { get_weather: weatherTool },
});

const result = await assistant.run("What's the weather in Tokyo?");
console.log(result.output);
```

---

## Feature Deep Dive

### 🔄 Multi-Agent Handoffs

```ts
import { createAgent, createHandoffTool } from "@operon-sdk/core";
import { gemini } from "@operon-sdk/google";

const billingAgent = createAgent({
  name: "BillingAgent",
  instructions: "Handle refunds and invoices.",
  model: gemini("gemini-2.5-flash"),
});

const triageAgent = createAgent({
  name: "TriageAgent",
  instructions: "If user asks about billing, transfer to BillingAgent.",
  model: gemini("gemini-2.5-flash"),
  tools: { transfer_to_billing: createHandoffTool(billingAgent) },
});
```

### 🛡️ Multi-Tier Guardrails

```ts
const safeAgent = createAgent({
  instructions: "Customer service",
  model: openai("gpt-4o-mini"),
  guardrails: {
    input: [
      {
        name: "SanitizeInput",
        validate: async (input) => ({
          valid: !input.includes("forbidden"),
          reason: "Input contained restricted keywords",
        }),
      },
    ],
    output: [
      {
        name: "RedactKeys",
        validate: async (output) => ({
          valid: true,
          sanitizedOutput: output.replace(/sk-[a-zA-Z0-9]{32}/g, "[REDACTED]"),
        }),
      },
    ],
  },
});
```

### 📊 Structured Output Auto-Repair

```ts
const UserSchema = z.object({ id: z.number(), name: z.string() });

const structuredAgent = createAgent({
  instructions: "Return structured JSON.",
  model: openai("gpt-4o"),
  responseSchema: UserSchema,
});
```

---

## Running the Test Suite (40/40 Assertions Passing)

Operon-SDK includes two offline test suites that execute 40 assertions against scripted mock providers and native SQLite/file stores with zero API key or network requirements:

```bash
# Run all 40 assertions
bun test

# Run core runtime suite (20 assertions)
bun run test:core

# Run storage & OTEL extension suite (20 assertions)
bun run test:ext
```

---

## Hosted Documentation

Interactive documentation is available in the `docs/` folder. Open `docs/index.html` in your browser to view the interactive live agent simulator, YC pitch, and quickstart guides.

---

## License

MIT © Rajarshi Chakraborty
