/** Multi agent handoff utilities context transfer and loop prevention */
import { AgentInstance, HandoffResult, AnyTool } from "./types.js";
export interface HandoffOptions {
    reason?: string;
    contextData?: Record<string, unknown>;
}
export declare function handoffTo(targetAgent: AgentInstance<any>, options?: HandoffOptions): HandoffResult;
export declare function createHandoffTool(targetAgent: AgentInstance<any>): AnyTool;
export declare class HandoffTracker {
    private visitedAgents;
    constructor(initialAgentName: string);
    recordTransition(targetAgentName: string): void;
    getSequence(): string[];
}
