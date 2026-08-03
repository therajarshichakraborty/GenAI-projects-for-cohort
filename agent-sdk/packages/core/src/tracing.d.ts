/** Execution trace recorder for logging steps model calls tool calls and timing */
import { RunTrace, TraceStep, Usage } from "./types.js";
export declare class TraceCollector {
    private trace;
    private stepCounter;
    constructor(runId: string, agentName: string);
    recordStep(action: TraceStep["action"], details: Record<string, unknown>, durationMs: number): void;
    addTokens(usage?: Usage): void;
    recordHandoff(from: string, to: string, reason?: string): void;
    finish(output?: unknown, error?: string): RunTrace;
    getTrace(): RunTrace;
}
