/** Google Gemini provider implementation mapping Operon messages and tool definitions to Gemini API */
import { ModelProvider, ModelProviderOptions } from "@operon-sdk/core";
export interface GeminiProviderOptions extends ModelProviderOptions {
    apiVersion?: string;
}
export declare function gemini(modelName?: string, options?: GeminiProviderOptions): ModelProvider;
