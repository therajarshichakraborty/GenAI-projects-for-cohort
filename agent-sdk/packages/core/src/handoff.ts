/** Multi agent handoff utilities context transfer and loop prevention */

import { AgentInstance, HandoffResult, AnyTool } from "./types.js";
import { HandoffLoopError } from "./errors.js";
import { tool } from "./tool.js";
import { z } from "zod";

export interface HandoffOptions {
  reason?: string;
  contextData?: Record<string, unknown>;
}

export function handoffTo(
  targetAgent: AgentInstance<any>,
  options?: HandoffOptions
): HandoffResult {
  return {
    __isHandoff: true,
    targetAgent,
    reason: options?.reason,
    contextData: options?.contextData,
  };
}

export function createHandoffTool(targetAgent: AgentInstance<any>): AnyTool {
  return tool({
    name: `transfer_to_${targetAgent.name.toLowerCase().replace(/[^a-z0-9_]/g, "_")}`,
    description: `Transfer execution context to ${targetAgent.name} agent`,
    schema: z.object({
      reason: z.string().optional().describe("Reason for handoff"),
      contextData: z.record(z.unknown()).optional().describe("Contextual data to pass along"),
    }),
    execute: async (input) => {
      return handoffTo(targetAgent, input);
    },
  });
}

export class HandoffTracker {
  private visitedAgents: string[] = [];

  constructor(initialAgentName: string) {
    this.visitedAgents.push(initialAgentName);
  }

  public recordTransition(targetAgentName: string): void {
    if (this.visitedAgents.includes(targetAgentName)) {
      const cycle = [...this.visitedAgents, targetAgentName];
      throw new HandoffLoopError(cycle);
    }
    this.visitedAgents.push(targetAgentName);
  }

  public getSequence(): string[] {
    return [...this.visitedAgents];
  }
}
