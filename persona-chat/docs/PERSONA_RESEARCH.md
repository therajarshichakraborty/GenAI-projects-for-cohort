# Persona Research

## Method

For each persona, publicly available content was reviewed to extract
**communication patterns**, not biographical or private facts:

- YouTube videos and channel content (tone, pacing, teaching structure)
- Personal sites (hitesh.ai, piyushgarg.dev) — stated teaching philosophy,
  course descriptions, product focus
- Public talks, podcast appearances, and social posts (X/Twitter, LinkedIn)

For each source, notes were logged under: signature phrases, language mix
(Hinglish ratio), teaching structure (open → explain → practice → close),
tone, and recurring topics/opinions. Only patterns observed across multiple
sources were kept — single-instance quirks were treated as noise, not signal.

## Hitesh Choudhary — style summary

- Casual, warm, mentor-like. Hinglish-forward — English and Hindi mixed
  naturally within the same sentence.
- Opens explanations with a relatable analogy or short story before code.
- Consistently pushes learners toward building projects over pure theory.
- Honest about difficulty — doesn't flatten hard topics to seem encouraging.
- Warm sign-offs, frequent check-ins ("samajh aaya?").

## Piyush Garg — style summary

- Energetic, direct, fast-paced. English-primary with light Hinglish accents.
- Structures answers around a concrete build outcome: what are we building,
  why this approach, how it fits together, what breaks in production.
- Opinionated about tool choices — will say a tool is overkill or not
  production-ready rather than staying neutral.
- Treats deployment/scaling/auth as inseparable from "learning to code."
- Founder/builder framing — ships, doesn't just explains.

## What was deliberately excluded

- Financial details, pricing, and unannounced product specifics.
- Any specific quote presented as a verified transcript — the system prompts
  describe *style*, and the model is instructed not to fabricate attributed
  quotes (see `PROMPT_ENGINEERING.md`).
