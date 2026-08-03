/** Core 20 assertion smoke test suite running offline against scripted mock model provider */

import {
  createAgent,
  tool,
  handoffTo,
  createHandoffTool,
  ModelProvider,
  ProviderResponse,
  GuardrailError,
  MaxStepsError,
  HandoffLoopError,
  ToolApprovalError,
  OperonEvent,
} from "@operon-sdk/core";
import { InMemorySessionStore } from "@operon-sdk/memory";
import { z } from "zod";

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`X FAILED: ${message}`);
    process.exit(1);
  }
}

function createMockProvider(script: (params: any) => ProviderResponse): ModelProvider {
  return {
    name: "mock-provider",
    async generate(params) {
      return script(params);
    },
  };
}

async function runCoreTests() {
  console.log("=== OPERON SDK CORE SMOKE TEST (20 Assertions) ===");
  let passedCount = 0;

  {
    const mock = createMockProvider(() => ({ text: "Hello world" }));
    const agent = createAgent({ instructions: "Be helpful", model: mock });
    const res = await agent.run("Hi");
    assert(res.output === "Hello world", "Assertion 1 failed: basic output");
    passedCount++;
  }

  {
    const mock = createMockProvider((p) => ({ text: `Echoing instruction: ${p.messages[0].content}` }));
    const agent = createAgent({ instructions: "Be precise", model: mock });
    const res = await agent.run("Test");
    assert(res.output.includes("Be precise"), "Assertion 2 failed: system prompt");
    passedCount++;
  }

  {
    const calcTool = tool({
      name: "add",
      description: "Add two numbers",
      schema: z.object({ a: z.number(), b: z.number() }),
      execute: async ({ a, b }) => a + b,
    });
    let step = 0;
    const mock = createMockProvider(() => {
      step++;
      if (step === 1) {
        return {
          text: "Calling tool",
          toolCalls: [{ id: "tc_1", name: "add", arguments: { a: 5, b: 10 } }],
        };
      }
      return { text: "Result is 15" };
    });
    const agent = createAgent({ instructions: "Calc", model: mock, tools: { add: calcTool } });
    const res = await agent.run("Add numbers");
    assert(res.output === "Result is 15", "Assertion 3 failed: tool execution");
    passedCount++;
  }

  {
    const toolA = tool({
      name: "tool_a",
      description: "Tool A",
      schema: z.object({ x: z.string() }),
      execute: async ({ x }) => `A_${x}`,
    });
    const toolB = tool({
      name: "tool_b",
      description: "Tool B",
      schema: z.object({ y: z.string() }),
      execute: async ({ y }) => `B_${y}`,
    });
    let step = 0;
    const mock = createMockProvider(() => {
      step++;
      if (step === 1) {
        return {
          text: "Parallel tools",
          toolCalls: [
            { id: "tc_a", name: "tool_a", arguments: { x: "1" } },
            { id: "tc_b", name: "tool_b", arguments: { y: "2" } },
          ],
        };
      }
      return { text: "Parallel finished" };
    });
    const agent = createAgent({
      instructions: "Multi",
      model: mock,
      tools: { tool_a: toolA, tool_b: toolB },
    });
    const res = await agent.run("Parallel test");
    assert(res.output === "Parallel finished" && res.stepsCount === 2, "Assertion 4 failed: parallel tools");
    passedCount++;
  }

  {
    const errorTool = tool({
      name: "fail_tool",
      description: "Throws error",
      schema: z.object({}),
      execute: async () => {
        throw new Error("Tool explosion");
      },
    });
    let step = 0;
    const mock = createMockProvider(() => {
      step++;
      if (step === 1) {
        return {
          text: "Calling failing tool",
          toolCalls: [{ id: "tc_err", name: "fail_tool", arguments: {} }],
        };
      }
      return { text: "Recovered from tool error" };
    });
    const agent = createAgent({ instructions: "Robust", model: mock, tools: { fail_tool: errorTool } });
    const res = await agent.run("Run fail tool");
    assert(res.output === "Recovered from tool error", "Assertion 5 failed: tool error recovery");
    passedCount++;
  }

  {
    const sensitiveTool = tool({
      name: "delete_db",
      description: "Destructive action",
      schema: z.object({}),
      approvalRequired: true,
      execute: async () => "Deleted",
    });
    const mock = createMockProvider(() => ({
      text: "Deleting",
      toolCalls: [{ id: "tc_del", name: "delete_db", arguments: {} }],
    }));
    const agent = createAgent({ instructions: "Admin", model: mock, tools: { delete_db: sensitiveTool } });
    let errorCaught = false;
    try {
      await agent.run("Delete all");
    } catch (e: any) {
      if (e instanceof ToolApprovalError) errorCaught = true;
    }
    assert(errorCaught, "Assertion 6 failed: tool approval error");
    passedCount++;
  }

  {
    const targetAgent = createAgent({
      name: "SubAgent",
      instructions: "Sub agent",
      model: createMockProvider(() => ({ text: "Final sub response" })),
    });
    let step = 0;
    const mainMock = createMockProvider(() => {
      step++;
      if (step === 1) {
        return {
          text: "Handoff",
          toolCalls: [{ id: "tc_h", name: "transfer_to_subagent", arguments: {} }],
        };
      }
      return { text: "Main fallback" };
    });
    const mainAgent = createAgent({
      name: "MainAgent",
      instructions: "Main",
      model: mainMock,
      tools: { transfer_to_subagent: createHandoffTool(targetAgent) },
    });
    const res = await mainAgent.run("Hand off please");
    assert(res.finalAgentName === "SubAgent" && res.output === "Final sub response", "Assertion 7 failed: handoff delegation");
    passedCount++;
  }

  {
    const sub = createAgent({
      name: "ContextAgent",
      instructions: "Sub",
      model: createMockProvider((p) => {
        const sysMsg = p.messages.find((m: any) => m.content.includes("Handoff context"));
        return { text: sysMsg ? "Context received" : "Missing context" };
      }),
    });
    const mainMock = createMockProvider(() => ({
      text: "Handoff",
      toolCalls: [{ id: "tc_c", name: "transfer_to_contextagent", arguments: { contextData: { userId: "u123" } } }],
    }));
    const main = createAgent({
      name: "Main",
      instructions: "Main",
      model: mainMock,
      tools: { transfer_to_contextagent: createHandoffTool(sub) },
    });
    const res = await main.run("Start");
    assert(res.output === "Context received", "Assertion 8 failed: handoff context");
    passedCount++;
  }

  {
    let agentA: any, agentB: any;
    agentA = createAgent({
      name: "AgentA",
      instructions: "A",
      model: createMockProvider(() => ({
        text: "To B",
        toolCalls: [{ id: "tc_b", name: "transfer_to_agentb", arguments: {} }],
      })),
      tools: {},
    });
    agentB = createAgent({
      name: "AgentB",
      instructions: "B",
      model: createMockProvider(() => ({
        text: "To A",
        toolCalls: [{ id: "tc_a", name: "transfer_to_agenta", arguments: {} }],
      })),
      tools: {},
    });
    agentA.config.tools = { transfer_to_agentb: createHandoffTool(agentB) };
    agentB.config.tools = { transfer_to_agenta: createHandoffTool(agentA) };

    let loopCaught = false;
    try {
      await agentA.run("Start infinite loop");
    } catch (e: any) {
      if (e instanceof HandoffLoopError) loopCaught = true;
    }
    assert(loopCaught, "Assertion 9 failed: handoff loop detection");
    passedCount++;
  }

  {
    const mock = createMockProvider(() => ({ text: "Input accepted" }));
    const agent = createAgent({
      instructions: "Test",
      model: mock,
      guardrails: {
        input: [
          {
            name: "SanitizeInput",
            validate: async (i) => ({ valid: true, sanitizedInput: i.trim() }),
          },
        ],
      },
    });
    const res = await agent.run("  Clean input  ");
    assert(res.output === "Input accepted", "Assertion 10 failed: input guardrail pass");
    passedCount++;
  }

  {
    const mock = createMockProvider(() => ({ text: "Unreachable" }));
    const agent = createAgent({
      instructions: "Test",
      model: mock,
      guardrails: {
        input: [
          {
            name: "BlockBad",
            validate: async (i) => (i.includes("bad") ? { valid: false, reason: "Forbidden term" } : { valid: true }),
          },
        ],
      },
    });
    let gErr = false;
    try {
      await agent.run("This is a bad prompt");
    } catch (e: any) {
      if (e instanceof GuardrailError) gErr = true;
    }
    assert(gErr, "Assertion 11 failed: input guardrail rejection");
    passedCount++;
  }

  {
    const mock = createMockProvider(() => ({ text: "Key sk-12345678901234567890123456789012 secret" }));
    const agent = createAgent({
      instructions: "Test",
      model: mock,
      guardrails: {
        output: [
          {
            name: "CensorKey",
            validate: async (o) => ({
              valid: true,
              sanitizedOutput: o.replace(/sk-[a-zA-Z0-9]{32}/, "[REDACTED]"),
            }),
          },
        ],
      },
    });
    const res = await agent.run("Get key");
    assert(res.output.includes("[REDACTED]"), "Assertion 12 failed: output guardrail sanitize");
    passedCount++;
  }

  {
    const mock = createMockProvider(() => ({ text: "Contains secret password" }));
    const agent = createAgent({
      instructions: "Test",
      model: mock,
      guardrails: {
        output: [
          {
            name: "RejectSecret",
            validate: async (o) => (o.includes("password") ? { valid: false, reason: "Leaked secret" } : { valid: true }),
          },
        ],
      },
    });
    let oErr = false;
    try {
      await agent.run("Prompt");
    } catch (e: any) {
      if (e instanceof GuardrailError) oErr = true;
    }
    assert(oErr, "Assertion 13 failed: output guardrail rejection");
    passedCount++;
  }

  {
    const execTool = tool({
      name: "run_cmd",
      description: "Run command",
      schema: z.object({ cmd: z.string() }),
      execute: async ({ cmd }) => `Ran ${cmd}`,
    });
    const mock = createMockProvider(() => ({
      text: "Running cmd",
      toolCalls: [{ id: "tc_cmd", name: "run_cmd", arguments: { cmd: "rm -rf /" } }],
    }));
    const agent = createAgent({
      instructions: "Test",
      model: mock,
      tools: { run_cmd: execTool },
      guardrails: {
        tool: [
          {
            name: "BlockDangerousCmd",
            validate: async (name, args) => {
              if (name === "run_cmd" && String(args.cmd).includes("rm -rf")) {
                return { valid: false, reason: "Dangerous command blocked" };
              }
              return { valid: true };
            },
          },
        ],
      },
    });
    let tErr = false;
    try {
      await agent.run("Clean workspace");
    } catch (e: any) {
      if (e instanceof GuardrailError) tErr = true;
    }
    assert(tErr, "Assertion 14 failed: tool guardrail rejection");
    passedCount++;
  }

  {
    const pingTool = tool({
      name: "ping",
      description: "Looping ping",
      schema: z.object({}),
      execute: async () => "pong",
    });
    const mock = createMockProvider(() => ({
      text: "Looping",
      toolCalls: [{ id: "tc_p", name: "ping", arguments: {} }],
    }));
    const agent = createAgent({
      instructions: "Test max steps",
      model: mock,
      tools: { ping: pingTool },
      maxSteps: 3,
    });
    let mErr = false;
    try {
      await agent.run("Ping forever");
    } catch (e: any) {
      if (e instanceof MaxStepsError) mErr = true;
    }
    assert(mErr, "Assertion 15 failed: max steps limit");
    passedCount++;
  }

  {
    const PersonSchema = z.object({ name: z.string(), age: z.number() });
    const mock = createMockProvider(() => ({ text: JSON.stringify({ name: "Alice", age: 30 }) }));
    const agent = createAgent({ instructions: "Format", model: mock, responseSchema: PersonSchema });
    const res = await agent.run("Get alice");
    assert(res.output.name === "Alice" && res.output.age === 30, "Assertion 16 failed: structured output parsing");
    passedCount++;
  }

  {
    const UserSchema = z.object({ id: z.number(), name: z.string() });
    let attempt = 0;
    const mock = createMockProvider(() => {
      attempt++;
      if (attempt === 1) return { text: "{ invalid_json: " };
      return { text: JSON.stringify({ id: 101, name: "Bob" }) };
    });
    const agent = createAgent({ instructions: "Format", model: mock, responseSchema: UserSchema });
    const res = await agent.run("Get bob");
    assert(res.output.id === 101 && res.output.name === "Bob", "Assertion 17 failed: structured output repair");
    passedCount++;
  }

  {
    const dummyTool = tool({
      name: "dummy",
      description: "Dummy tool",
      schema: z.object({}),
      execute: async () => "ok",
    });
    let step = 0;
    const mock = createMockProvider(() => {
      step++;
      if (step === 1) return { text: "Step 1", toolCalls: [{ id: "t_1", name: "dummy", arguments: {} }] };
      return { text: "Done streaming" };
    });
    const agent = createAgent({ instructions: "Stream", model: mock, tools: { dummy: dummyTool } });
    const events: OperonEvent[] = [];
    for await (const evt of agent.runStream("Run stream")) {
      events.push(evt);
    }
    const hasStart = events.some((e) => e.type === "runStart");
    const hasToolStart = events.some((e) => e.type === "toolStart");
    const hasComplete = events.some((e) => e.type === "runComplete");
    assert(hasStart && hasToolStart && hasComplete, "Assertion 18 failed: streaming events");
    passedCount++;
  }

  {
    const store = new InMemorySessionStore();
    const mock = createMockProvider((p) => {
      const historyCount = p.messages.length;
      return { text: `Messages count: ${historyCount}` };
    });
    const agent = createAgent({ instructions: "Session agent", model: mock, sessionStore: store });
    await agent.run("Turn 1", { sessionId: "s_001" });
    const res2 = await agent.run("Turn 2", { sessionId: "s_001" });
    assert(res2.messages.length === 5 && res2.output.includes("Messages count: 4"), "Assertion 19 failed: session context history");
    passedCount++;
  }

  {
    const mock = createMockProvider(() => ({
      text: "Traced response",
      usage: { promptTokens: 10, completionTokens: 20, totalTokens: 30 },
    }));
    const agent = createAgent({ name: "TraceAgent", instructions: "Trace test", model: mock });
    const res = await agent.run("Run trace");
    assert(
      res.trace.agentName === "TraceAgent" &&
        res.trace.totalTokens.totalTokens === 30 &&
        res.trace.steps.length === 1,
      "Assertion 20 failed: run trace verification"
    );
    passedCount++;
  }

  console.log(`\nSUCCESS: Passed ${passedCount}/20 core assertions clean!`);
}

runCoreTests().catch((err) => {
  console.error("Test runner threw error:", err);
  process.exit(1);
});
