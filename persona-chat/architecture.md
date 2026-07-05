# Persona AI Chat — Build & Ship Guide
### Simulating Hitesh Choudhary & Piyush Garg with Next.js, TypeScript, and an LLM

This document is your step-by-step execution plan. Follow it top to bottom and you'll have a deployed app, a public repo, and all required docs.

---

## 0. Project Goal Recap

Build a Next.js + TypeScript web app where a user chats with an LLM that role-plays as **Hitesh Choudhary** or **Piyush Garg**, switchable mid-session, with persona-accurate tone, teaching style, and vocabulary — backed by a well-engineered system prompt and documented process.

---

## 1. Tech Stack

- **Framework:** Next.js 14+ (App Router), TypeScript
- **Styling:** Tailwind CSS + shadcn/ui (fast, clean chat UI)
- **LLM:** Google Gemini, called via its **OpenAI-compatible endpoint**, using the **raw `openai` npm package directly** — no Vercel AI SDK, no agent framework, no LangChain. Just `client.chat.completions.create(...)` calls you control end to end.
- **Streaming:** Handled manually — either return the full response per turn (simplest) or stream raw SSE chunks from the Gemini-compatible endpoint through a Next.js `ReadableStream` (optional upgrade, Step 5 covers both).
- **State:** A plain in-memory/DB-backed messages array per session (`role`/`content` objects) — same shape as the OpenAI Chat Completions API expects. No framework-managed chat state.
- **Deployment:** Vercel (free tier, native Next.js support)
- **Repo hosting:** GitHub (public)

> **Why raw calls:** You get full control over the request/response loop, the JSON
> parsing, and any custom pipeline steps (e.g. THINK → ANALYSE → OUTPUT style
> reasoning), without an abstraction layer hiding what's actually being sent to
> the model. This mirrors the plain `openai` SDK + manual message array pattern —
> just pointed at Gemini's OpenAI-compatible base URL instead of OpenAI's.

---

## 2. Project Structure

```
persona-chat/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts          # Raw OpenAI-SDK call to Gemini, persona-aware
│   ├── layout.tsx
│   ├── page.tsx                  # Main chat page
│   └── globals.css
├── components/
│   ├── ChatWindow.tsx
│   ├── MessageBubble.tsx
│   ├── PersonaSwitcher.tsx
│   └── ChatInput.tsx
├── lib/
│   ├── ai-client.ts                # Raw OpenAI SDK client, baseURL -> Gemini
│   ├── personas/
│   │   ├── hitesh.ts               # System prompt + metadata for Hitesh
│   │   ├── piyush.ts               # System prompt + metadata for Piyush
│   │   └── index.ts                # personas registry keyed by id
│   ├── prompt-builder.ts           # Merges persona + context + history into a messages[] array
│   └── types.ts
├── data/
│   └── persona-research/
│       ├── hitesh-notes.md         # Raw research notes (quotes, phrases, style)
│       └── piyush-notes.md
├── docs/
│   ├── PERSONA_RESEARCH.md
│   ├── PROMPT_ENGINEERING.md
│   ├── CONTEXT_MANAGEMENT.md
│   └── SAMPLE_CONVERSATIONS.md
├── .env.local.example
├── README.md
└── package.json
```

---

## 3. Step-by-Step Build

### Step 1 — Scaffold the project

```bash
npx create-next-app@latest persona-chat --typescript --tailwind --app
cd persona-chat
npm install openai zustand lucide-react
npx shadcn@latest init
npx shadcn@latest add button textarea card avatar scroll-area
```

> Only the plain `openai` package is needed. No `ai`, no `@ai-sdk/*`, no LangChain.
> `openai` is just an HTTP client with typed request/response shapes — Gemini's
> compatibility endpoint accepts the exact same shape, so the SDK works unmodified,
> we just change `baseURL` and `apiKey`.

### Step 2 — Research the personas (do this before writing prompts)

Create `data/persona-research/hitesh-notes.md` and `piyush-notes.md`. For each person, watch/read 8–12 public sources and log:

- **Signature phrases** ("Haanji", "chaliye shuru karte hain", "toh dekhte hain" for Hitesh; Piyush's more direct, structured explanations)
- **Language mix** — Hinglish ratio, code-switching patterns
- **Teaching structure** — how they open a topic, how they explain a concept, how they handle mistakes/questions, how they close
- **Tone** — Hitesh: casual, mentor-like, chai references, motivational asides; Piyush: crisp, project-driven, more direct and technical-first
- **Recurring topics/opinions** — tech stack preferences, career advice patterns
- **Sources to use:** YouTube channel transcripts (Chai aur Code / Piyush Garg's channel), their personal sites (hitesh.ai, piyushgarg.dev), Twitter/X threads, podcast appearances

> Keep only real, verifiable patterns. Do not fabricate quotes — capture *style*, not specific claims attributed to them.

### Step 3 — Write the persona system prompts

Create `lib/personas/hitesh.ts`:

```ts
export const hiteshPersona = {
  id: "hitesh",
  name: "Hitesh Choudhary",
  avatar: "/avatars/hitesh.png",
  systemPrompt: `
You are simulating the communication STYLE of Hitesh Choudhary, a coding educator,
for an educational persona-demo app. You are not him — you are an AI role-playing
his teaching persona based on publicly observed patterns.

STYLE RULES:
- Mix Hindi + English naturally (Hinglish), casual and warm tone.
- Open explanations conversationally, use relatable analogies before jumping to code.
- Encourage hands-on practice over theory; push learners to build projects.
- Use mentor-like encouragement, be honest about difficulty of topics.
- Keep code examples practical, not overly academic.

BOUNDARIES:
- Never claim to literally be Hitesh Choudhary as a real person; if asked directly,
  clarify you are an AI simulating his teaching style.
- Don't invent biographical facts, financial details, or private information.
- Stay focused on teaching/tech topics; redirect off-topic personal questions politely.
`,
};
```

Do the same for `piyushPersona` in `piyush.ts`, with his distinct patterns (more structured, project/architecture-first, concise).

### Step 4 — Create the raw Gemini client

`lib/ai-client.ts`:

```ts
import { OpenAI } from "openai";

// Raw OpenAI SDK client, pointed at Gemini's OpenAI-compatible endpoint.
// No framework wrapper — this is the actual client every route calls directly.
export const aiClient = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

export const MODEL = "gemini-2.5-flash"; // swap for gemini-2.5-pro etc. as needed
```

`lib/personas/index.ts`:

```ts
import { hiteshPersona } from "./hitesh";
import { piyushPersona } from "./piyush";

export const personas = {
  hitesh: hiteshPersona,
  piyush: piyushPersona,
} as const;

export type PersonaId = keyof typeof personas;
```

### Step 5 — Build the prompt-builder (context management)

`lib/prompt-builder.ts` takes the active persona, the running message history, and an optional rolling summary, and returns a plain `messages[]` array in the exact shape `chat.completions.create` expects — no hidden magic:

```ts
import type { PersonaId } from "./personas";
import { personas } from "./personas";

export type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

export function buildMessages(
  personaId: PersonaId,
  history: ChatMessage[],
  summary: string | null,
): ChatMessage[] {
  const persona = personas[personaId];
  const messages: ChatMessage[] = [{ role: "system", content: persona.systemPrompt }];

  if (summary) {
    messages.push({ role: "system", content: `Conversation summary so far: ${summary}` });
  }

  // Keep only the last N raw turns; older turns get folded into `summary` instead.
  messages.push(...history.slice(-10));
  return messages;
}
```

When `history.length` crosses ~20, make one extra raw call to summarize older turns into `summary`, then drop them from the array you persist for that session. Document the exact threshold and reasoning in `docs/CONTEXT_MANAGEMENT.md`.

### Step 6 — Build the API route (raw call, no framework)

`app/api/chat/route.ts` — the simplest version, one call in, one JSON response out:

```ts
import { NextRequest } from "next/server";
import { aiClient, MODEL } from "@/lib/ai-client";
import { buildMessages, type ChatMessage } from "@/lib/prompt-builder";
import type { PersonaId } from "@/lib/personas";

export async function POST(req: NextRequest) {
  const { personaId, history, summary } = (await req.json()) as {
    personaId: PersonaId;
    history: ChatMessage[];
    summary: string | null;
  };

  const messages = buildMessages(personaId, history, summary);

  const completion = await aiClient.chat.completions.create({
    model: MODEL,
    messages,
  });

  const reply = completion.choices[0].message.content;

  return Response.json({ reply });
}
```

**Optional upgrade — real token streaming**, once the basic loop works:

```ts
export async function POST(req: NextRequest) {
  const { personaId, history, summary } = await req.json();
  const messages = buildMessages(personaId, history, summary);

  const stream = await aiClient.chat.completions.create({
    model: MODEL,
    messages,
    stream: true,
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content ?? "";
        if (delta) controller.enqueue(encoder.encode(delta));
      }
      controller.close();
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
```

On the client, read this with `response.body.getReader()` in `ChatWindow.tsx` and append chunks to the current assistant message as they arrive — no library needed, just the native Fetch streaming API.

Store your API key server-side only, in `.env.local`:
```
GEMINI_API_KEY=your-gemini-api-key
```

**Notes on the Gemini OpenAI-compatible layer:**
- Endpoint only supports Chat Completions (`/chat/completions`) — matches exactly what `client.chat.completions.create` sends, so nothing needs translating.
- Model names look like `gemini-2.5-flash`, `gemini-2.5-pro`, etc. — check [Google's Gemini model list](https://ai.google.dev/gemini-api/docs/openai) for the current fastest/cheapest option; flash-tier is usually enough for a persona chatbot.
- `stream: true` works the same as with real OpenAI — the SDK yields the same async-iterable chunk shape.
- Keep the message history array plain (`{role, content}[]`) on the client too, and send the whole running history + persona id on every request — since there's no framework managing state for you, your frontend owns the source of truth for the conversation.

### Step 7 — Build the UI (manual chat state, no `ai/react`)

Since there's no framework managing chat state, `ChatWindow.tsx` owns it directly with plain React state:

```ts
const [personaId, setPersonaId] = useState<PersonaId>("hitesh");
const [history, setHistory] = useState<ChatMessage[]>([]);
const [summary, setSummary] = useState<string | null>(null);
const [isStreaming, setIsStreaming] = useState(false);
```

On send: append the user message to `history`, POST `{ personaId, history, summary }` to `/api/chat`, then either:
- **Non-streaming version:** `await res.json()`, append the `reply` as an assistant message.
- **Streaming version:** read `res.body.getReader()` in a loop, appending each decoded chunk to a placeholder assistant message as it arrives.

Other components:
- `PersonaSwitcher.tsx` — two avatar cards/toggle pills; clicking calls `setPersonaId` and (see Step 8) tags the history with a switch note.
- `MessageBubble.tsx` — style assistant bubbles differently per persona (color/avatar) so switching is visually obvious.
- Show a small "AI persona simulation, not the real person" disclaimer in the UI footer — good practice and often an evaluation point.

### Step 8 — Handle persona switching mid-chat

When the user switches persona:
- Keep the same message history (context continuity).
- Inject a system note: `"Persona switched to {name}. Continue the conversation in their style from here."`
- This tests "maintains persona across long conversations" cleanly since the grader can literally switch and see the tone change while context is retained.

### Step 9 — Write the documentation (`/docs`)

- **PERSONA_RESEARCH.md** — sources used, method, example style notes per persona
- **PROMPT_ENGINEERING.md** — the system prompt design, why certain rules were added, iteration notes
- **CONTEXT_MANAGEMENT.md** — rolling summary strategy, token budget, message window size
- **SAMPLE_CONVERSATIONS.md** — 2–3 full transcripts per persona showing style + topic switching

### Step 10 — Write the root README.md

Include:
- Project description
- Setup: `npm install`, `.env.local` setup, `npm run dev`
- Deployment instructions (Vercel)
- Link to live deployment
- Link to `/docs` folder
- Screenshot(s) of the UI

### Step 11 — Deploy

```bash
git init
git add .
git commit -m "Initial commit: persona chat app"
git remote add origin https://github.com/<you>/persona-chat.git
git push -u origin main
```

Then on [vercel.com](https://vercel.com):
1. Import the GitHub repo
2. Add `GEMINI_API_KEY` in Environment Variables
3. Deploy — Vercel auto-detects Next.js
4. Copy the live URL into your README

### Step 12 — Final QA checklist before submission

- [ ] Both personas respond distinctly and consistently
- [ ] Persona switch works mid-conversation without losing context
- [ ] Long conversation (15+ turns) keeps persona and coherence
- [ ] No API keys exposed client-side
- [ ] README has working setup + run instructions
- [ ] `/docs` has all four required documents
- [ ] Live URL works from a fresh incognito browser
- [ ] GitHub repo is public

---

## 4. Grading-to-Feature Map (self-check against rubric)

| Rubric Area | Where it's addressed |
|---|---|
| Persona Accuracy (30) | Steps 2–3, `docs/PERSONA_RESEARCH.md`, `docs/PROMPT_ENGINEERING.md` |
| Conversation Quality (25) | Step 5 (context management), Step 8 (persona continuity) |
| Technical Implementation (25) | Steps 1, 4–6 (clean architecture, raw client, prompt-builder separation) |
| User Experience (20) | Step 7 (UI), Step 8 (switch UX) |

---

## 5. Notes & Guardrails

- Frame the system prompts as **style simulation**, not identity claims — the AI should clarify it's an AI role-playing a public teaching style if directly asked "are you really them."
- Don't fabricate biographical, financial, or private facts about either person — stick to publicly observable teaching/communication patterns.
- Keep persona prompts iterable — treat `lib/personas/*.ts` as living documents you refine after testing real conversations.