/** Core agent creation factory runtime loop tool executor and event producer */

import { z } from "zod";
import {
  AgentConfig,
  AgentInstance,
  HandoffResult,
  Message,
  OperonEvent,
  RunOptions,
  RunResult,
  ToolContext,
  AnyTool,
} from "./types.js";
import {
  MaxStepsError,
  StructuredOutputError,
  ToolApprovalError,
  GuardrailError,
} from "./errors.js";
import { GuardrailEvaluator } from "./guardrail.js";
import { HandoffTracker } from "./handoff.js";
import { TraceCollector } from "./tracing.js";
import { OperonEventEmitter } from "./events.js";

function generateRunId(): string {
  return `run_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createAgent<TOutput = string>(
  config: AgentConfig<TOutput>
): AgentInstance<TOutput> {
  const agentName = config.name || "OperonAgent";

  async function executeLoop(
    input: string,
    options: RunOptions | undefined,
    emitter: OperonEventEmitter
  ): Promise<RunResult<TOutput>> {
    const runId = generateRunId();
    const startTime = Date.now();
    const maxSteps = config.maxSteps || 15;
    const maxRetries = config.retryConfig?.maxRetries || 2;
    const backoffMs = config.retryConfig?.backoffMs || 200;

    const tracker = new HandoffTracker(agentName);
    const traceCollector = new TraceCollector(runId, agentName);

    emitter.emit({ type: "runStart", runId, agentName });

    let sanitizedInput = input;
    try {
      sanitizedInput = await GuardrailEvaluator.evaluateInput(
        config.guardrails?.input,
        input
      );
    } catch (err: any) {
      if (err instanceof GuardrailError) {
        emitter.emit({
          type: "guardrailTriggered",
          guardrailName: err.guardrailName,
          phase: "input",
          reason: err.message,
        });
      }
      throw err;
    }

    let messages: Message[] = [];

    if (options?.sessionId && config.sessionStore) {
      const session = await config.sessionStore.loadSession(options.sessionId);
      if (session) {
        messages = [...session.messages];
      }
    }

    if (messages.length === 0) {
      messages.push({ role: "system", content: config.instructions });
    }

    messages.push({ role: "user", content: sanitizedInput });

    let currentAgentName = agentName;
    let currentAgentConfig: AgentConfig<any> = config;
    let currentTools: Record<string, AnyTool> = { ...(currentAgentConfig.tools || {}) };

    let stepCount = 0;
    let finalOutput: any = null;
    let isComplete = false;
    let repairAttempts = 0;

    while (stepCount < maxSteps && !isComplete) {
      stepCount++;

      if (options?.signal?.aborted) {
        throw new Error("Execution aborted by signal");
      }

      if (config.timeoutMs && Date.now() - startTime > config.timeoutMs) {
        throw new Error(`Execution timed out after ${config.timeoutMs}ms`);
      }

      const modelStartTime = Date.now();
      let providerResponse: any = null;

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          providerResponse = await currentAgentConfig.model.generate({
            messages,
            tools: currentTools,
            responseSchema: currentAgentConfig.responseSchema,
            signal: options?.signal,
          });
          break;
        } catch (err: any) {
          if (attempt === maxRetries) throw err;
          await delay(backoffMs * Math.pow(2, attempt));
        }
      }

      const modelDuration = Date.now() - modelStartTime;
      traceCollector.recordStep(
        "model_call",
        {
          agent: currentAgentName,
          text: providerResponse.text,
          toolCallsCount: providerResponse.toolCalls?.length || 0,
        },
        modelDuration
      );
      traceCollector.addTokens(providerResponse.usage);

      if (providerResponse.text) {
        emitter.emit({ type: "textDelta", content: providerResponse.text });
      }

      if (providerResponse.toolCalls && providerResponse.toolCalls.length > 0) {
        messages.push({
          role: "assistant",
          content: providerResponse.text || "",
          toolCalls: providerResponse.toolCalls,
        });

        const toolExecPromises = providerResponse.toolCalls.map(async (tc: any) => {
          const targetTool = currentTools[tc.name];
          const toolStart = Date.now();

          if (!targetTool) {
            const errorMsg = `Tool ${tc.name} is not defined for agent ${currentAgentName}`;
            emitter.emit({
              type: "toolEnd",
              toolName: tc.name,
              result: null,
              error: errorMsg,
            });
            return {
              tcId: tc.id,
              name: tc.name,
              result: JSON.stringify({ error: errorMsg }),
              isHandoff: false,
            };
          }

          if (targetTool.approvalRequired) {
            throw new ToolApprovalError(tc.name);
          }

          try {
            await GuardrailEvaluator.evaluateTool(
              currentAgentConfig.guardrails?.tool,
              tc.name,
              tc.arguments
            );
          } catch (gErr: any) {
            if (gErr instanceof GuardrailError) {
              emitter.emit({
                type: "guardrailTriggered",
                guardrailName: gErr.guardrailName,
                phase: "tool",
                reason: gErr.message,
              });
            }
            throw gErr;
          }

          emitter.emit({ type: "toolStart", toolName: tc.name, args: tc.arguments });

          const toolContext: ToolContext = {
            agentName: currentAgentName,
            runId,
            memory: currentAgentConfig.memory,
          };

          let rawResult: any;
          let toolError: string | undefined;

          try {
            rawResult = await targetTool.execute(tc.arguments, toolContext);
          } catch (tErr: any) {
            toolError = tErr.message || String(tErr);
            rawResult = { error: toolError };
          }

          const toolDuration = Date.now() - toolStart;
          traceCollector.recordStep(
            "tool_exec",
            { tool: tc.name, args: tc.arguments, result: rawResult, error: toolError },
            toolDuration
          );

          emitter.emit({
            type: "toolEnd",
            toolName: tc.name,
            result: rawResult,
            error: toolError,
          });

          if (rawResult && typeof rawResult === "object" && rawResult.__isHandoff) {
            return {
              tcId: tc.id,
              name: tc.name,
              result: rawResult as HandoffResult,
              isHandoff: true,
            };
          }

          return {
            tcId: tc.id,
            name: tc.name,
            result: typeof rawResult === "string" ? rawResult : JSON.stringify(rawResult),
            isHandoff: false,
          };
        });

        const toolExecResults = await Promise.all(toolExecPromises);

        let handoffOccurred = false;
        for (const res of toolExecResults) {
          if (res.isHandoff) {
            const hRes = res.result as HandoffResult;
            const targetAgent = hRes.targetAgent;
            tracker.recordTransition(targetAgent.name);

            emitter.emit({
              type: "handoffStart",
              from: currentAgentName,
              to: targetAgent.name,
              reason: hRes.reason,
            });

            traceCollector.recordHandoff(currentAgentName, targetAgent.name, hRes.reason);
            traceCollector.recordStep(
              "handoff",
              { from: currentAgentName, to: targetAgent.name, reason: hRes.reason },
              0
            );

            currentAgentName = targetAgent.name;
            currentAgentConfig = targetAgent.config;
            currentTools = { ...(currentAgentConfig.tools || {}) };

            if (hRes.contextData) {
              messages.push({
                role: "system",
                content: `Handoff context from ${currentAgentName}: ${JSON.stringify(hRes.contextData)}`,
              });
            }

            messages.push({
              role: "tool",
              toolCallId: res.tcId,
              name: res.name,
              content: `Handoff initiated to agent ${targetAgent.name}`,
            });

            handoffOccurred = true;
            break;
          } else {
            messages.push({
              role: "tool",
              toolCallId: res.tcId,
              name: res.name,
              content: res.result as string,
            });
          }
        }

        if (handoffOccurred) {
          continue;
        }
      } else {
        const rawText = providerResponse.text || "";
        messages.push({ role: "assistant", content: rawText });

        let evaluatedText = rawText;
        try {
          evaluatedText = await GuardrailEvaluator.evaluateOutput(
            currentAgentConfig.guardrails?.output,
            rawText
          );
        } catch (oErr: any) {
          if (oErr instanceof GuardrailError) {
            emitter.emit({
              type: "guardrailTriggered",
              guardrailName: oErr.guardrailName,
              phase: "output",
              reason: oErr.message,
            });
          }
          throw oErr;
        }

        if (currentAgentConfig.responseSchema) {
          try {
            let jsonParsed: any;
            try {
              jsonParsed = JSON.parse(evaluatedText);
            } catch {
              const jsonMatch = evaluatedText.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
              if (jsonMatch) {
                jsonParsed = JSON.parse(jsonMatch[0]);
              } else {
                throw new Error("Invalid JSON structure in text");
              }
            }
            finalOutput = currentAgentConfig.responseSchema.parse(jsonParsed);
            isComplete = true;
          } catch (valErr: any) {
            repairAttempts++;
            if (repairAttempts > 2) {
              throw new StructuredOutputError(evaluatedText, valErr.message || String(valErr));
            }
            messages.push({
              role: "user",
              content: `Validation failed: ${valErr.message}. Please return valid JSON adhering strictly to the schema.`,
            });
          }
        } else {
          finalOutput = evaluatedText;
          isComplete = true;
        }
      }
    }

    if (!isComplete && stepCount >= maxSteps) {
      throw new MaxStepsError(maxSteps, currentAgentName);
    }

    if (options?.sessionId && config.sessionStore) {
      await config.sessionStore.saveSession({
        sessionId: options.sessionId,
        messages,
      });
    }

    const runTrace = traceCollector.finish(finalOutput);

    const result: RunResult<TOutput> = {
      runId,
      output: finalOutput as TOutput,
      messages,
      trace: runTrace,
      finalAgentName: currentAgentName,
      stepsCount: stepCount,
    };

    emitter.emit({ type: "runComplete", result });
    return result;
  }

  return {
    name: agentName,
    config,
    async run(input: string, options?: RunOptions): Promise<RunResult<TOutput>> {
      const emitter = new OperonEventEmitter();
      try {
        return await executeLoop(input, options, emitter);
      } catch (err: any) {
        emitter.emit({ type: "runFailed", error: err });
        throw err;
      }
    },
    async *runStream(input: string, options?: RunOptions): AsyncIterable<OperonEvent> {
      const emitter = new OperonEventEmitter();
      const queue: OperonEvent[] = [];
      let isDone = false;
      let runtimeError: Error | null = null;

      emitter.on((event) => {
        queue.push(event);
      });

      const executionPromise = executeLoop(input, options, emitter)
        .then(() => {
          isDone = true;
        })
        .catch((err) => {
          runtimeError = err;
          isDone = true;
        });

      while (!isDone || queue.length > 0) {
        if (queue.length > 0) {
          yield queue.shift()!;
        } else {
          await delay(10);
        }
      }

      await executionPromise;
      if (runtimeError) {
        throw runtimeError;
      }
    },
  };
}
