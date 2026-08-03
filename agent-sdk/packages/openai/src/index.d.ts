/** OpenAI provider implementation mapping Operon messages and tool definitions to OpenAI chat API */
import { ModelProvider, ModelProviderOptions } from "@operon-sdk/core";
export interface OpenAIProviderOptions extends ModelProviderOptions {
    baseURL?: string;
}
export declare function openai(modelName?: string, options?: OpenAIProviderOptions): ModelProvider;
