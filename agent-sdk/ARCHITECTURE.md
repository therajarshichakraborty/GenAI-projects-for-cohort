# Architecture & Design Decisions: Operon-SDK

Operon-SDK is designed as an open-source, provider-agnostic TypeScript SDK built specifically for the **Bun** runtime (with full Node.js compatibility). Inspired by genetic operons (coordinated functional gene clusters), Operon-SDK manages multi-agent handoffs, guardrails, tools, and state persistence with explicit deterministic execution loops.

## Core Architectural Layers

```
+-----------------------------------------------------------------------+
|                           Application Code                            |
+-----------------------------------------------------------------------+
|                               Agent Loop                              |
|                     (createAgent / executeLoop)                       |
+-------------------+-------------------+-------------------------------+
|  Guardrail Engine | Handoff Tracker   | Structured Output & Repair    |
| (Input/Output/Tool| (Cycle Prevention)| (Zod Schema Validation)       |
+-------------------+-------------------+-------------------------------+
|                      Model Provider Abstraction                        |
|        +------------------------------+-------------------------+     |
|        |   @operon-sdk/openai         |   @operon-sdk/google    |     |
|        +------------------------------+-------------------------+     |
+-----------------------------------------------------------------------+
|               Storage & Telemetry Layer (Memory / OTEL)               |
|      InMemoryStorage / FileMemory / SqliteMemory / OTLP Exporter      |
+-----------------------------------------------------------------------+
```

## Key Architectural Principles

### 1. Provider Abstraction
Agents interact with models through a unified `ModelProvider` interface:
```ts
export interface ModelProvider {
  name: string;
  generate(params: {
    messages: Message[];
    tools?: Record<string, AnyTool>;
    responseSchema?: z.ZodType<unknown>;
    signal?: AbortSignal;
  }): Promise<ProviderResponse>;
}
```
Operon-SDK provides dedicated adapters for **OpenAI** (`@operon-sdk/openai`) and **Google Gemini** (`@operon-sdk/google`).

### 2. Multi-Agent Handoffs with Cycle Prevention
Multi-agent delegation is implemented via the `handoffTo()` function and `createHandoffTool()`. State context is passed cleanly to target agents. To prevent infinite delegation loops, the runtime maintains a `HandoffTracker`. If an agent attempts to hand off to an agent already in the current run sequence, a `HandoffLoopError` is raised immediately.

### 3. Multi-Tier Guardrails
Guardrails are evaluated at three explicit checkpoints:
- **Input Guardrail**: Evaluates and sanitizes prompt input prior to sending to LLMs.
- **Tool Guardrail**: Evaluates tool invocation arguments before execution (e.g. blocking destructive commands or checking parameters).
- **Output Guardrail**: Evaluates and censors generated output text before returning or validating schema.

### 4. Structured Output with Auto-Repair
When `responseSchema` is provided:
1. The agent requests JSON formatted output.
2. Output is parsed and validated using Zod.
3. If JSON validation fails, the validation error message is appended to the message history and fed back to the LLM for an automatic repair attempt (up to `maxRetries`).

### 5. Memory & Session Isolation
The state architecture strictly decouples:
- **Agent Configuration**: Instructions, tools, guardrails, model provider.
- **Run State**: Transient memory, active step index, step trace.
- **Session State**: Multi-turn conversation message history persisted via `Memory` and `SessionStore` implementations (`InMemory`, `FileMemory`, `SqliteMemory`).

### 6. OpenTelemetry Tracing
Every execution step generates structured trace records. Using `@operon-sdk/otel`, traces can be exported directly as standard OTLP JSON spans to Grafana Tempo, Jaeger, or Honeycomb.
