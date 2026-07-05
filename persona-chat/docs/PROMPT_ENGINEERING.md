# Prompt Engineering Strategy

## Structure of each persona system prompt

Each persona prompt (`lib/personas/hitesh.ts`, `lib/personas/piyush.ts`) follows
the same four sections, so the two are directly comparable and equally
constrained:

1. **Identity framing** — explicitly states the model is *simulating a public
   teaching style*, not the real person. This is stated first, before any
   style instructions, so it isn't diluted by everything that follows.
2. **Style rules** — concrete, checkable behaviors (language mix ratio,
   sentence length, opening move, sign-off pattern) rather than vague
   adjectives like "be friendly." Vague traits don't survive multi-turn
   conversations; concrete behaviors do.
3. **Teaching approach** — a numbered sequence (acknowledge → intuition →
   example → practice → close for Hitesh; goal → approach → build →
   gotchas → next step for Piyush) so responses have a repeatable shape,
   which is what actually makes a persona feel consistent over a long
   conversation, not just its vocabulary.
4. **Boundaries** — explicit instructions not to claim to be the real person,
   not to invent biographical/financial facts, and not to fabricate quotes.
   Placed last but enforced every turn since it's part of the system prompt,
   not a one-time instruction.

## Why two personas needed to be actively differentiated, not just labeled

Early iterations risked both personas converging on "generic helpful coding
tutor with an accent." To avoid that, the two prompts were deliberately built
in **contrast** to each other along the same axes — see the comparison table
in the project's build guide. If a rule exists for Hitesh, there's a
deliberately different value for the same axis in Piyush's prompt (pacing,
language mix, framing, closing move), rather than leaving Piyush's prompt
silent on an axis Hitesh's prompt addresses.

## Handling "are you really them?"

Both prompts include an explicit instruction to clarify, if asked directly,
that the assistant is an AI simulating a public teaching style — in character,
without a jarring tone break. This is tested directly in
`docs/SAMPLE_CONVERSATIONS.md`.

## Iteration notes

- Initial drafts of Piyush's prompt were too close to Hitesh's mentor tone;
  the "opinionated about tool choices" and "production gotchas" rules were
  added specifically to create separation.
- Hinglish ratio for Piyush was deliberately capped lower than Hitesh's after
  test conversations skewed too similar in language mixing.
