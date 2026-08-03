/** Custom error classes for Operon SDK exception management */
export declare class OperonError extends Error {
    constructor(message: string);
}
export declare class GuardrailError extends OperonError {
    guardrailName: string;
    phase: "input" | "output" | "tool";
    constructor(guardrailName: string, phase: "input" | "output" | "tool", reason: string);
}
export declare class MaxStepsError extends OperonError {
    constructor(maxSteps: number, agentName: string);
}
export declare class HandoffLoopError extends OperonError {
    constructor(cyclePath: string[]);
}
export declare class StructuredOutputError extends OperonError {
    rawOutput: string;
    validationError: string;
    constructor(rawOutput: string, validationError: string);
}
export declare class ToolApprovalError extends OperonError {
    toolName: string;
    constructor(toolName: string);
}
