import { NextRequest } from "next/server";
import { aiClient, MODEL } from "@/lib/ai-client";
import { buildMessages } from "@/lib/prompt-builder";
import type { ChatMessage, PersonaId } from "@/lib/types";

export const runtime = "nodejs";

interface ChatRequestBody {
  personaId: PersonaId;
  history: ChatMessage[];
  summary: string | null;
}

export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { personaId, history, summary } = body;

  if (!personaId || !Array.isArray(history)) {
    return Response.json(
      { error: "personaId and history are required" },
      { status: 400 },
    );
  }

  const messages = buildMessages(personaId, history, summary ?? null);

  try {
    const stream = await aiClient.chat.completions.create({
      model: MODEL as string,
      messages,
      stream: true,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const delta = chunk.choices[0]?.delta?.content ?? "";
            if (delta) controller.enqueue(encoder.encode(delta));
          }
        } catch (err) {
          controller.enqueue(
            encoder.encode(
              "\n\n[stream interrupted — please try again]",
            ),
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[api/chat] Gemini request failed:", err);
    return Response.json(
      { error: "The model request failed. Check GEMINI_API_KEY and try again." },
      { status: 502 },
    );
  }
}
