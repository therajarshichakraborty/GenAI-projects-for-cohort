export type Role = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  personaId?: PersonaId; // which persona authored/received this turn (for display only)
}

export type PersonaId = "hitesh" | "piyush";

export interface Persona {
  id: PersonaId;
  name: string;
  tagline: string;
  initials: string;
  systemPrompt: string;
}
