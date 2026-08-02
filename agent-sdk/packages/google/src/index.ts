/** Google Gemini provider implementation mapping Operon messages and tool definitions to Gemini API */

import { ModelProvider, ModelProviderOptions, Message, ProviderResponse, AnyTool } from "@operon-sdk/core";
import { zodToGeminiSchema } from "./gemini-schema.js";

export interface GeminiProviderOptions extends ModelProviderOptions {
  apiVersion?: string;
}

export function gemini(modelName: string = "gemini-2.5-flash", options?: GeminiProviderOptions): ModelProvider {
  const apiKey = options?.apiKey ||
    (typeof process !== "undefined" ? process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY : "") || "";

  return {
    name: `gemini:${modelName}`,
    async generate(params): Promise<ProviderResponse> {
      let systemInstruction: string | undefined;
      const contents: any[] = [];

      for (const m of params.messages) {
        if (m.role === "system") {
          systemInstruction = m.content;
        } else if (m.role === "user") {
          contents.push({ role: "user", parts: [{ text: m.content }] });
        } else if (m.role === "assistant") {
          const parts: any[] = [];
          if (m.content) parts.push({ text: m.content });
          if (m.toolCalls) {
            for (const tc of m.toolCalls) {
              parts.push({
                functionCall: {
                  name: tc.name,
                  args: tc.arguments,
                },
              });
            }
          }
          contents.push({ role: "model", parts });
        } else if (m.role === "tool") {
          contents.push({
            role: "function",
            parts: [
              {
                functionResponse: {
                  name: m.name || "tool",
                  response: { result: m.content },
                },
              },
            ],
          });
        }
      }

      let functionDeclarations: any[] | undefined;
      if (params.tools && Object.keys(params.tools).length > 0) {
        functionDeclarations = Object.values(params.tools).map((t: AnyTool) => ({
          name: t.name,
          description: t.description,
          parameters: zodToGeminiSchema(t.schema),
        }));
      }

      const body: Record<string, unknown> = {
        contents,
        generationConfig: {
          temperature: options?.temperature ?? 0.7,
        },
      };

      if (systemInstruction) {
        body.systemInstruction = {
          parts: [{ text: systemInstruction }],
        };
      }

      if (functionDeclarations) {
        body.tools = [{ functionDeclarations }];
      }

      if (params.responseSchema) {
        (body.generationConfig as any).responseMimeType = "application/json";
      }

      if (!apiKey) {
        throw new Error("GEMINI_API_KEY or GOOGLE_API_KEY is not set in environment or options");
      }

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: params.signal,
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Gemini API error (${res.status}): ${errorText}`);
      }

      const data: any = await res.json();
      const candidate = data.candidates?.[0];
      const parts = candidate?.content?.parts || [];

      let textOutput = "";
      const toolCalls: any[] = [];

      for (const part of parts) {
        if (part.text) {
          textOutput += part.text;
        }
        if (part.functionCall) {
          toolCalls.push({
            id: `call_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            name: part.functionCall.name,
            arguments: part.functionCall.args || {},
          });
        }
      }

      const usageMetadata = data.usageMetadata;

      return {
        text: textOutput,
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        finishReason: toolCalls.length > 0 ? "tool_calls" : "stop",
        usage: usageMetadata
          ? {
              promptTokens: usageMetadata.promptTokenCount || 0,
              completionTokens: usageMetadata.candidatesTokenCount || 0,
              totalTokens: usageMetadata.totalTokenCount || 0,
            }
          : undefined,
      };
    },
  };
}
