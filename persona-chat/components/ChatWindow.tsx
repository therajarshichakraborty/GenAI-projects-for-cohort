"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, PersonaId } from "@/lib/types";
import { personaList, getPersona } from "@/lib/personas";
import { buildPersonaSwitchNote, SUMMARY_TRIGGER } from "@/lib/prompt-builder";
import MessageBubble from "./MessageBubble";
import PersonaSwitcher from "./PersonaSwitcher";
import ChatInput from "./ChatInput";
import ThemeToggle from "./ThemeToggle";
import { ArrowLeft } from "lucide-react";

function uid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const SUGGESTED_PROMPTS: Record<PersonaId, string[]> = {
  hitesh: [
    "How should I start learning DSA from scratch?",
    "React seekhna hai — kahan se shuru karu?",
    "What's your advice for a first job in tech?",
  ],
  piyush: [
    "How do I structure a production-ready Node.js API?",
    "Walk me through deploying a full-stack app with Docker.",
    "What should I know before I add auth to my app?",
  ],
};

interface ChatWindowProps {
  initialPersonaId?: PersonaId;
  onBackToLanding?: () => void;
}

export default function ChatWindow({
  initialPersonaId = "hitesh",
  onBackToLanding,
}: ChatWindowProps) {
  const [personaId, setPersonaId] = useState<PersonaId>(initialPersonaId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const persona = getPersona(personaId);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isStreaming]);

  function handleSwitchPersona(newId: PersonaId) {
    if (newId === personaId || isStreaming) return;
    if (messages.length > 0) {
      const note: ChatMessage = {
        id: uid(),
        role: "system",
        content: buildPersonaSwitchNote(newId),
      };
      setMessages((prev) => [...prev, note]);
    }
    setPersonaId(newId);
    setError(null);
  }

  async function maybeSummarize(fullHistory: ChatMessage[]) {
    const conversational = fullHistory.filter((m) => m.role !== "system");
    if (conversational.length < SUMMARY_TRIGGER) return;

    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: fullHistory, previousSummary: summary }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.summary) {
        setSummary(data.summary);
        // Drop everything except the most recent turns — the summary now
        // carries the older context. Keeps every future /api/chat call cheap.
        setMessages((prev) => prev.slice(-10));
      }
    } catch {
      // Summarization is a best-effort optimization; silently skip on failure.
    }
  }

  async function handleSend(text: string) {
    setError(null);
    const userMessage: ChatMessage = { id: uid(), role: "user", content: text, personaId };
    const historyForRequest = [...messages, userMessage];
    setMessages(historyForRequest);

    const assistantId = uid();
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", personaId },
    ]);
    setIsStreaming(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personaId, history: historyForRequest, summary }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Request failed");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullReply = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        fullReply += chunk;
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: fullReply } : m)),
        );
      }

      const finalHistory = [
        ...historyForRequest,
        { id: assistantId, role: "assistant" as const, content: fullReply, personaId },
      ];
      await maybeSummarize(finalHistory);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setIsStreaming(false);
    }
  }

  const visibleMessages = messages.filter((m) => m.role !== "system");

  return (
    <div data-persona={personaId} className="relative flex min-h-screen flex-col bg-bg">
      <div className="ambient-glow" />

      <header className="sticky top-0 z-20 flex flex-col gap-4 border-b border-border bg-bg/75 px-6 py-5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {onBackToLanding && (
            <button
              onClick={onBackToLanding}
              disabled={isStreaming}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-text shadow-sm transition-all duration-200 hover:bg-surface2 disabled:cursor-not-allowed disabled:opacity-50 active:scale-95"
              aria-label="Go back to landing page"
            >
              <ArrowLeft className="h-4.5 w-4.5" />
            </button>
          )}
          <div>
            <h1 className="font-display text-lg font-semibold tracking-tight text-text flex items-center gap-2">
              Persona Chat
              <span className="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-accent-strong">
                Live
              </span>
            </h1>
            <p className="mt-0.5 text-[13px] text-muted">
              Talking with <span className="font-medium text-accent-strong">{persona.name}</span> —{" "}
              {persona.tagline}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <PersonaSwitcher
            personas={personaList}
            activeId={personaId}
            onSwitch={handleSwitchPersona}
            disabled={isStreaming}
          />
          <ThemeToggle />
        </div>
      </header>

      <main
        ref={scrollRef}
        className="chat-scroll relative z-10 flex-1 overflow-y-auto px-6 py-6"
      >
        <div className="mx-auto flex max-w-2xl flex-col gap-5">
          {visibleMessages.length === 0 && (
            <div className="animate-rise rounded-2xl border border-border bg-surface p-6 shadow-premium dark:shadow-premium-dark">
              <p className="font-display text-base font-medium text-text">{persona.tagline}</p>
              <p className="mt-1 text-[13px] text-muted">
                Try one of these, or ask anything about code and career.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                {SUGGESTED_PROMPTS[personaId].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handleSend(prompt)}
                    className="rounded-xl border border-border bg-surface2 px-3.5 py-2.5 text-left text-[13px] text-muted transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/50 hover:bg-surface hover:text-text hover:shadow-sm"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {visibleMessages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              persona={getPersona(message.personaId ?? personaId)}
              isStreaming={isStreaming && message.role === "assistant" && message.content === ""}
            />
          ))}

          {error && (
            <div className="animate-rise rounded-xl border border-red-900/30 bg-red-950/20 px-4 py-3 text-[13px] text-red-400 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </div>
          )}
        </div>
      </main>

      <footer className="sticky bottom-0 z-20 border-t border-border bg-bg/75 px-6 py-4 backdrop-blur-md">
        <div className="mx-auto max-w-2xl">
          <ChatInput
            onSend={handleSend}
            disabled={isStreaming}
            placeholder={`Message ${persona.name.split(" ")[0]}...`}
          />
          <p className="mt-2.5 text-center text-[11px] text-muted">
            AI persona simulation — not the real person. Responses reflect a
            researched teaching style, not verified statements.
          </p>
        </div>
      </footer>
    </div>
  );
}