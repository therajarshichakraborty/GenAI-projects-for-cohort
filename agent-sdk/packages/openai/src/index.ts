/** OpenAI provider implementation mapping Operon messages and tool definitions to OpenAI chat API */

import { ModelProvider, ModelProviderOptions, Message, ProviderResponse, AnyTool } from "@operon-sdk/core";
import { zodToJsonSchema } from "./zod-helper.js";

export interface OpenAIProviderOptions extends ModelProviderOptions {
  baseURL?: string;
}

export function openai(modelName: string = "gpt-4o", options?: OpenAIProviderOptions): ModelProvider {
  const apiKey = options?.apiKey || (typeof process !== "undefined" ? process.env.OPENAI_API_KEY : "") || "";
  const baseURL = options?.baseURL || "https://api.openai.com/v1";

  return {
    name: `openai:${modelName}`,
    async generate(params): Promise<ProviderResponse> {
      const formattedMessages = params.messages.map((m: Message) => {
        if (m.role === "tool") {
          return {
            role: "tool",
            tool_call_id: m.toolCallId,
            content: m.content,
          };
        }
        if (m.role === "assistant" && m.toolCalls && m.toolCalls.length > 0) {
          return {
            role: "assistant",
            content: m.content || null,
            tool_calls: m.toolCalls.map((tc) => ({
              id: tc.id,
              type: "function",
              function: {
                name: tc.name,
                arguments: JSON.stringify(tc.arguments),
              },
            })),
          };
        }
        return {
          role: m.role,
          content: m.content,
        };
      });

      let toolsFormatted: any[] | undefined;
      if (params.tools && Object.keys(params.tools).length > 0) {
        toolsFormatted = Object.values(params.tools).map((t: AnyTool) => ({
          type: "function",
          function: {
            name: t.name,
            description: t.description,
            parameters: zodToJsonSchema(t.schema),
          },
        }));
      }

      const body: Record<string, unknown> = {
        model: modelName,
        messages: formattedMessages,
        temperature: options?.temperature ?? 0.7,
      };

      if (options?.maxTokens) {
        body.max_tokens = options.maxTokens;
      }

      if (toolsFormatted) {
        body.tools = toolsFormatted;
      }

      if (params.responseSchema) {
        body.response_format = { type: "json_object" };
      }

      if (!apiKey) {
        throw new Error("OPENAI_API_KEY is not set in environment or options");
      }

      const res = await fetch(`${baseURL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
        signal: params.signal,
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`OpenAI API error (${res.status}): ${errorText}`);
      }

      const data: any = await res.json();
      const choice = data.choices?.[0];
      const message = choice?.message;

      let toolCalls: any[] | undefined;
      if (message?.tool_calls && message.tool_calls.length > 0) {
        toolCalls = message.tool_calls.map((tc: any) => ({
          id: tc.id,
          name: tc.function.name,
          arguments: JSON.parse(tc.function.arguments || "{}"),
        }));
      }

      return {
        text: message?.content || "",
        toolCalls,
        finishReason: choice?.finish_reason === "tool_calls" ? "tool_calls" : "stop",
        usage: data.usage
          ? {
              promptTokens: data.usage.prompt_tokens || 0,
              completionTokens: data.usage.completion_tokens || 0,
              totalTokens: data.usage.total_tokens || 0,
            }
          : undefined,
      };
    },
  };
}
