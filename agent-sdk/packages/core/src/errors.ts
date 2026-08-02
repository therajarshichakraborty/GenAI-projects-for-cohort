/** Custom error classes for Operon SDK exception management */

export class OperonError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OperonError";
  }
}

export class GuardrailError extends OperonError {
  public guardrailName: string;
  public phase: "input" | "output" | "tool";

  constructor(guardrailName: string, phase: "input" | "output" | "tool", reason: string) {
    super(`Guardrail [${guardrailName}] triggered during ${phase}: ${reason}`);
    this.name = "GuardrailError";
    this.guardrailName = guardrailName;
    this.phase = phase;
  }
}

export class MaxStepsError extends OperonError {
  constructor(maxSteps: number, agentName: string) {
    super(`Agent [${agentName}] exceeded maximum execution steps limit of ${maxSteps}`);
    this.name = "MaxStepsError";
  }
}

export class HandoffLoopError extends OperonError {
  constructor(cyclePath: string[]) {
    super(`Handoff loop detected across sequence: ${cyclePath.join(" -> ")}`);
    this.name = "HandoffLoopError";
  }
}

export class StructuredOutputError extends OperonError {
  public rawOutput: string;
  public validationError: string;

  constructor(rawOutput: string, validationError: string) {
    super(`Structured output validation failed: ${validationError}`);
    this.name = "StructuredOutputError";
    this.rawOutput = rawOutput;
    this.validationError = validationError;
  }
}

export class ToolApprovalError extends OperonError {
  public toolName: string;

  constructor(toolName: string) {
    super(`Tool [${toolName}] requires approval which was not granted`);
    this.name = "ToolApprovalError";
    this.toolName = toolName;
  }
}
