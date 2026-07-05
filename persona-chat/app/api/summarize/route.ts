import { NextRequest } from "next/server";
import { aiClient, MODEL } from "@/lib/ai-client";
import type { ChatMessage } from "@/lib/types";

export const runtime = "nodejs";

interface SummarizeRequestBody {
  history: ChatMessage[];
  previousSummary: string | null;
}

/**
 * Folds older turns into a compact running summary so the raw history array
 * sent on every /api/chat call stays bounded. Called by the client once the
 * conversation crosses SUMMARY_TRIGGER messages (see lib/prompt-builder.ts).
 */
export async function POST(req: NextRequest) {
  let body: SummarizeRequestBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { history, previousSummary } = body;

  if (!Array.isArray(history) || history.length === 0) {
    return Response.json({ error: "history is required" }, { status: 400 });
  }

  const transcript = history
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n");

  try {
    const completion = await aiClient.chat.completions.create({
      model: MODEL as string,
      messages: [
        {
          role: "system",
          content:
            "Summarize the following chat transcript into a short, dense paragraph capturing the topics discussed, any decisions or preferences the user stated, and the current unresolved question, if any. Do not editorialize. Keep it under 120 words.",
        },
        {
          role: "user",
          content: previousSummary
            ? `Previous summary: ${previousSummary}\n\nNew turns to fold in:\n${transcript}`
            : transcript,
        },
      ],
    });

    const summary = completion.choices[0]?.message?.content?.trim() ?? "";
    return Response.json({ summary });
  } catch (err) {
    console.error("[api/summarize] Gemini request failed:", err);
    return Response.json({ error: "Summarization failed" }, { status: 502 });
  }
}
