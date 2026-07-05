import type { ChatMessage, Persona } from "@/lib/types";
import Image from "next/image";

interface MessageBubbleProps {
  message: ChatMessage;
  persona: Persona;
  isStreaming?: boolean;
}

function renderContent(content: string) {
  const blockParts = content.split(/```([\s\S]*?)```/g);

  return blockParts.map((part, i) => {
    const isCodeBlock = i % 2 === 1;
    if (isCodeBlock) {
      return (
        <pre
          key={i}
          className="my-2.5 overflow-x-auto rounded-xl border border-border bg-surface2 p-4 font-mono text-[13px] leading-relaxed text-text shadow-sm"
        >
          <code>{part.replace(/^\w*\n/, "")}</code>
        </pre>
      );
    }

    const inlineParts = part.split(/`([^`]+)`/g);
    return (
      <span key={i} className="whitespace-pre-wrap">
        {inlineParts.map((seg, j) => {
          const isInlineCode = j % 2 === 1;
          if (isInlineCode) {
            return (
              <code
                key={j}
                className="rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-[13px] text-accent-strong"
              >
                {seg}
              </code>
            );
          }

          const boldParts = seg.split(/\*\*([^*]+)\*\*/g);
          return boldParts.map((bSeg, k) => {
            const isBold = k % 2 === 1;
            if (isBold) {
              return (
                <strong key={k} className="font-bold text-text">
                  {bSeg}
                </strong>
              );
            }
            return bSeg;
          });
        })}
      </span>
    );
  });
}

export default function MessageBubble({ message, persona, isStreaming }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex w-full gap-3 animate-rise ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[12px] font-semibold shadow-sm overflow-hidden ${
          isUser
            ? "bg-surface2 text-muted"
            : "bg-accent-soft text-accent-strong ring-1 ring-inset ring-accent/15"
        }`}
        aria-hidden="true"
      >
        {isUser ? (
          "You"
        ) : (
          <Image
            src={persona.id === "hitesh" ? "/hitesh.png" : "/piyush.png"}
            alt={persona.name}
            width={32}
            height={32}
            className="h-full w-full object-cover object-top"
          />
        )}
      </div>

      <div
        className={`max-w-[78%] rounded-2xl border px-4 py-3 text-[14.5px] leading-relaxed shadow-sm ${
          isUser
            ? "border-border bg-surface2 text-text"
            : "border-border/70 border-l-[3px] border-l-accent bg-surface pl-4 text-text"
        }`}
      >
        {renderContent(message.content)}
        {isStreaming && <span className="stream-cursor" aria-hidden="true" />}
      </div>
    </div>
  );
}