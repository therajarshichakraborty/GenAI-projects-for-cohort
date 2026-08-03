/** Core type definitions and contracts for Operon SDK core runtime */
import { z } from "zod";
export type Role = "system" | "user" | "assistant" | "tool";
export interface ToolCall {
    id: string;
    name: string;
    arguments: Record<string, unknown>;
}
export interface Message {
    role: Role;
    content: string;
    name?: string;
    toolCallId?: string;
    toolCalls?: ToolCall[];
}
export interface Usage {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
}
export interface ProviderResponse {
    text: string;
    toolCalls?: ToolCall[];
    finishReason?: "stop" | "tool_calls" | "length" | "content_filter";
    usage?: Usage;
}
export interface ModelProviderOptions {
    temperature?: number;
    maxTokens?: number;
    apiKey?: string;
}
export interface ModelProvider {
    name: string;
    generate(params: {
        messages: Message[];
        tools?: Record<string, AnyTool>;
        responseSchema?: z.ZodType<unknown>;
        signal?: AbortSignal;
    }): Promise<ProviderResponse>;
}
export interface ToolContext {
    agentName: string;
    runId: string;
    memory?: Memory;
}
export interface AnyTool {
    name: string;
    description: string;
    schema: z.ZodType<unknown>;
    approvalRequired?: boolean;
    execute(input: any, context?: ToolContext): Promise<unknown>;
}
export interface InputGuardrail {
    name: string;
    validate(input: string): Promise<{
        valid: boolean;
        reason?: string;
        sanitizedInput?: string;
    }>;
}
export interface OutputGuardrail {
    name: string;
    validate(output: string): Promise<{
        valid: boolean;
        reason?: string;
        sanitizedOutput?: string;
    }>;
}
export interface ToolGuardrail {
    name: string;
    validate(toolName: string, args: Record<string, unknown>): Promise<{
        valid: boolean;
        reason?: string;
    }>;
}
export interface AgentGuardrails {
    input?: InputGuardrail[];
    output?: OutputGuardrail[];
    tool?: ToolGuardrail[];
}
export interface HandoffRequest {
    targetAgent: AgentInstance;
    reason?: string;
    contextData?: Record<string, unknown>;
}
export interface HandoffResult {
    __isHandoff: true;
    targetAgent: AgentInstance;
    reason?: string;
    contextData?: Record<string, unknown>;
}
export interface Memory {
    get(key: string): Promise<unknown | null>;
    set(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<void>;
    clear(): Promise<void>;
}
export interface SessionData {
    sessionId: string;
    messages: Message[];
    metadata?: Record<string, unknown>;
}
export interface SessionStore {
    loadSession(sessionId: string): Promise<SessionData | null>;
    saveSession(session: SessionData): Promise<void>;
}
export interface TraceStep {
    stepIndex: number;
    timestamp: number;
    action: "model_call" | "tool_exec" | "handoff" | "guardrail" | "error";
    details: Record<string, unknown>;
    durationMs: number;
}
export interface RunTrace {
    runId: string;
    agentName: string;
    startTime: number;
    endTime?: number;
    steps: TraceStep[];
    totalTokens: Usage;
    handoffs: Array<{
        from: string;
        to: string;
        reason?: string;
    }>;
    status: "success" | "failed" | "handoff";
    output?: unknown;
    error?: string;
}
export interface RetryConfig {
    maxRetries?: number;
    backoffMs?: number;
}
export interface AgentConfig<TOutput = string> {
    name?: string;
    instructions: string;
    model: ModelProvider;
    tools?: Record<string, AnyTool>;
    memory?: Memory;
    sessionStore?: SessionStore;
    guardrails?: AgentGuardrails;
    maxSteps?: number;
    timeoutMs?: number;
    responseSchema?: z.ZodType<TOutput>;
    retryConfig?: RetryConfig;
}
export interface RunOptions {
    sessionId?: string;
    contextData?: Record<string, unknown>;
    signal?: AbortSignal;
}
export interface RunResult<TOutput = string> {
    runId: string;
    output: TOutput;
    messages: Message[];
    trace: RunTrace;
    finalAgentName: string;
    stepsCount: number;
}
export interface AgentInstance<TOutput = string> {
    name: string;
    config: AgentConfig<TOutput>;
    run(input: string, options?: RunOptions): Promise<RunResult<TOutput>>;
    runStream(input: string, options?: RunOptions): AsyncIterable<OperonEvent>;
}
export type OperonEvent = {
    type: "runStart";
    runId: string;
    agentName: string;
} | {
    type: "textDelta";
    content: string;
} | {
    type: "toolStart";
    toolName: string;
    args: Record<string, unknown>;
} | {
    type: "toolEnd";
    toolName: string;
    result: unknown;
    error?: string;
} | {
    type: "handoffStart";
    from: string;
    to: string;
    reason?: string;
} | {
    type: "guardrailTriggered";
    guardrailName: string;
    phase: "input" | "output" | "tool";
    reason: string;
} | {
    type: "runComplete";
    result: RunResult<any>;
} | {
    type: "runFailed";
    error: Error;
};
