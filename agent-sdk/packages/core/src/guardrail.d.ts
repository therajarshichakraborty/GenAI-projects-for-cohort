/** Guardrail evaluation pipeline for verifying inputs outputs and tool parameters */
import { InputGuardrail, OutputGuardrail, ToolGuardrail } from "./types.js";
export declare class GuardrailEvaluator {
    static evaluateInput(guardrails: InputGuardrail[] | undefined, input: string): Promise<string>;
    static evaluateOutput(guardrails: OutputGuardrail[] | undefined, output: string): Promise<string>;
    static evaluateTool(guardrails: ToolGuardrail[] | undefined, toolName: string, args: Record<string, unknown>): Promise<void>;
}
