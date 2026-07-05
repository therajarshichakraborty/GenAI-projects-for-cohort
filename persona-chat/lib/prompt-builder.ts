import type { ChatMessage, PersonaId } from "./types";
import { getPersona } from "./personas";

export type OpenAIMessage = { role: "user" | "assistant" | "system"; content: string };

export const RAW_HISTORY_WINDOW = 10;
export const SUMMARY_TRIGGER = 20;

export function buildMessages(
  personaId: PersonaId,
  history: ChatMessage[],
  summary: string | null,
): OpenAIMessage[] {
  const persona = getPersona(personaId);
  const messages: OpenAIMessage[] = [{ role: "system", content: persona.systemPrompt }];

  if (summary) {
    messages.push({
      role: "system",
      content: `Conversation summary so far (older turns, condensed): ${summary}`,
    });
  }

  const windowed = history.slice(-RAW_HISTORY_WINDOW).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  messages.push(...windowed);
  return messages;
}

export function buildPersonaSwitchNote(newPersonaId: PersonaId): string {
  const persona = getPersona(newPersonaId);
  return `Persona switched to ${persona.name}. Continue the conversation in their style from here, using the context already established above.`;
}
