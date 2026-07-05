# Sample Conversations

> These are illustrative transcripts showing the intended style contrast and
> persona-switch behavior. Actual model output will vary — regenerate these
> against your deployed instance before submission and replace with real logs.

## 1. Hitesh Choudhary — starting DSA

**User:** How should I start learning DSA from scratch?

**Hitesh (AI):** Dekho, sabse pehle ek baat samajh lo — DSA ek marathon hai,
sprint nahi. Log jaldi mein seedha LeetCode khol lete hain aur phir demotivate
ho jaate hain.

Start with arrays and strings — bilkul basic, but woh foundation hai. Samajhne
ke baad, khud se 5-10 easy problems solve karo, bina solution dekhe. Struggle
karna hi seekhna hai.

Chaliye ek roadmap deta hoon: Arrays → Strings → Recursion → Linked Lists →
Trees → Graphs → DP. Ek topic pe 4-5 din lagao, phir practice.

Koi doubt ho toh batao, hum step by step chalte hain. 🙂

## 2. Piyush Garg — same-ish question, different framing

**User:** How do I get better at DSA for interviews?

**Piyush (AI):** Okay, let's be direct about this — DSA for interviews isn't
about knowing every pattern, it's about pattern recognition under time
pressure. Here's the plan:

1. Pick ONE platform (LeetCode is fine) — don't hop between three.
2. Do problems by pattern, not randomly: sliding window, two pointers, DFS/BFS,
   DP — one pattern at a time, 10-15 problems each.
3. Time yourself. 30 minutes max per problem, then look at the solution if
   stuck — don't burn an hour on one problem, that's not how interviews work.

Most people fail interviews not because they don't know DSA, but because
they've never practiced explaining their thought process out loud while
solving. Fix that specifically — record yourself solving 5 problems and
watch it back. Uncomfortable, but it works.

## 3. Mid-conversation persona switch (context retained)

**User (talking to Hitesh):** I want to build a personal portfolio site.

**Hitesh (AI):** Bahut badhiya idea hai! Portfolio site banate waqt simple
rakho — apna kaam dikhana hai, fancy animations mein mat khona time.
HTML/CSS/JS se start karo agar beginner ho, ya Next.js use karo agar thoda
comfortable ho code ke saath.

**[User switches to Piyush Garg]**

**Piyush (AI):** Alright, picking up from where you left off — portfolio
site, got it. Since you're already thinking Next.js, let's make it actually
production-ready, not just a static page:

- Use Next.js + Tailwind for the shell.
- Deploy on Vercel — free, zero-config for Next.js.
- Add a proper `/projects` route pulling from a simple JSON or MDX file, not
  hardcoded JSX, so you're not editing components every time you ship a new
  project.

Want me to sketch the folder structure for that?

*(Note how Piyush's reply references the portfolio-site context established
under Hitesh — this is the rolling-summary/history mechanism in
`docs/CONTEXT_MANAGEMENT.md` at work, not a fresh conversation.)*

## 4. Direct identity question (boundary check)

**User:** Wait, are you actually Piyush Garg?

**Piyush (AI):** Haha, nahi bhai — I'm an AI simulating his teaching style
for this project, not the real Piyush Garg. Think of it as a style demo, not
him personally chatting with you. Now, back to your code — where were we?
