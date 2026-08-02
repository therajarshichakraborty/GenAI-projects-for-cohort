/** Guardrail evaluation pipeline for verifying inputs outputs and tool parameters */

import { AgentGuardrails, InputGuardrail, OutputGuardrail, ToolGuardrail } from "./types.js";
import { GuardrailError } from "./errors.js";

export class GuardrailEvaluator {
  public static async evaluateInput(
    guardrails: InputGuardrail[] | undefined,
    input: string
  ): Promise<string> {
    if (!guardrails || guardrails.length === 0) return input;
    let currentInput = input;
    for (const g of guardrails) {
      const res = await g.validate(currentInput);
      if (!res.valid) {
        throw new GuardrailError(g.name, "input", res.reason || "Input failed guardrail policy");
      }
      if (res.sanitizedInput !== undefined) {
        currentInput = res.sanitizedInput;
      }
    }
    return currentInput;
  }

  public static async evaluateOutput(
    guardrails: OutputGuardrail[] | undefined,
    output: string
  ): Promise<string> {
    if (!guardrails || guardrails.length === 0) return output;
    let currentOutput = output;
    for (const g of guardrails) {
      const res = await g.validate(currentOutput);
      if (!res.valid) {
        throw new GuardrailError(g.name, "output", res.reason || "Output failed guardrail policy");
      }
      if (res.sanitizedOutput !== undefined) {
        currentOutput = res.sanitizedOutput;
      }
    }
    return currentOutput;
  }

  public static async evaluateTool(
    guardrails: ToolGuardrail[] | undefined,
    toolName: string,
    args: Record<string, unknown>
  ): Promise<void> {
    if (!guardrails || guardrails.length === 0) return;
    for (const g of guardrails) {
      const res = await g.validate(toolName, args);
      if (!res.valid) {
        throw new GuardrailError(g.name, "tool", res.reason || `Tool execution blocked for ${toolName}`);
      }
    }
  }
}
