/** Core agent creation factory runtime loop tool executor and event producer */
import { AgentConfig, AgentInstance } from "./types.js";
export declare function createAgent<TOutput = string>(config: AgentConfig<TOutput>): AgentInstance<TOutput>;
