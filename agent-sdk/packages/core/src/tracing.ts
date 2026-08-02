/** Execution trace recorder for logging steps model calls tool calls and timing */

import { RunTrace, TraceStep, Usage } from "./types.js";

export class TraceCollector {
  private trace: RunTrace;
  private stepCounter = 0;

  constructor(runId: string, agentName: string) {
    this.trace = {
      runId,
      agentName,
      startTime: Date.now(),
      steps: [],
      totalTokens: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      handoffs: [],
      status: "success",
    };
  }

  public recordStep(
    action: TraceStep["action"],
    details: Record<string, unknown>,
    durationMs: number
  ): void {
    this.stepCounter++;
    this.trace.steps.push({
      stepIndex: this.stepCounter,
      timestamp: Date.now(),
      action,
      details,
      durationMs,
    });
  }

  public addTokens(usage?: Usage): void {
    if (!usage) return;
    this.trace.totalTokens.promptTokens += usage.promptTokens || 0;
    this.trace.totalTokens.completionTokens += usage.completionTokens || 0;
    this.trace.totalTokens.totalTokens += usage.totalTokens || 0;
  }

  public recordHandoff(from: string, to: string, reason?: string): void {
    this.trace.handoffs.push({ from, to, reason });
  }

  public finish(output?: unknown, error?: string): RunTrace {
    this.trace.endTime = Date.now();
    this.trace.output = output;
    if (error) {
      this.trace.status = "failed";
      this.trace.error = error;
    }
    return this.trace;
  }

  public getTrace(): RunTrace {
    return this.trace;
  }
}
