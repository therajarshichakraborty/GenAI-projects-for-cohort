"use client";

import type { PersonaId } from "@/lib/types";
import ThemeToggle from "./ThemeToggle";
import Image from "next/image";
import { MessageSquare, Sparkles, Zap, Shield, ChevronRight } from "lucide-react";

interface LandingPageProps {
  onStartChat: (id: PersonaId) => void;
}

export default function LandingPage({ onStartChat }: LandingPageProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      {/* Decorative ambient background glows */}
      <div className="absolute top-0 left-1/4 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-accent/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 h-[500px] w-[500px] translate-x-1/2 rounded-full bg-zinc-500/10 blur-[120px] pointer-events-none" />

      {/* Navigation Header */}
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-bg/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-accent to-zinc-700 shadow-md">
              <MessageSquare className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-text">
                PersonaChat
              </span>
              <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-accent-strong">
                v1.0
              </span>
            </div>
          </div>

          <div className="hidden items-center gap-8 md:flex">
            <a href="#personas" className="text-sm font-medium text-muted transition-colors hover:text-text">
              Personas
            </a>
            <a href="#features" className="text-sm font-medium text-muted transition-colors hover:text-text">
              Features
            </a>
            <a href="#architecture" className="text-sm font-medium text-muted transition-colors hover:text-text">
              How it Works
            </a>
          </div>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            <button
              onClick={() => onStartChat("hitesh")}
              className="hidden rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground shadow-sm transition-all hover:brightness-110 active:scale-95 sm:inline-flex"
            >
              Launch Chat
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative z-10 mx-auto max-w-5xl px-6 pt-20 pb-16 text-center lg:pt-32">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-surface/50 px-3.5 py-1.5 text-xs font-medium text-muted shadow-sm backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          <span>Next-Generation AI Persona Simulation</span>
        </div>

        <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-text sm:text-6xl">
          Learn from the Masters.
          <span className="block mt-2 bg-gradient-to-r from-accent via-zinc-500 to-zinc-700 bg-clip-text text-transparent">
            Direct & Interactive.
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          Get high-fidelity mentoring and production code guidance by chatting with simulated AI personalities of top-tier creators. Practice DSA, inspect API designs, and plan your career path.
        </p>
      </header>

      {/* Creator Shell Boxes (Cards) */}
      <section id="personas" className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-8 md:grid-cols-2">
          {/* Hitesh Card */}
          <div className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border/60 bg-surface/40 p-8 shadow-premium transition-all duration-300 hover:-translate-y-1 hover:border-[hsl(30,96%,48%)]/50 hover:bg-surface/60 dark:shadow-premium-dark dark:hover:bg-surface/30">
            <div className="absolute top-0 right-0 h-40 w-40 translate-x-10 -translate-y-10 rounded-full bg-[hsl(30,96%,48%)]/5 blur-3xl transition-opacity group-hover:opacity-100" />
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-[hsl(30,96%,48%)]/30 bg-surface2 shadow-md">
                  <Image
                    src="/hitesh.png"
                    alt="Hitesh Choudhary"
                    fill
                    className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="rounded-full bg-[hsl(30,96%,48%)]/10 px-3 py-1 text-xs font-semibold text-[hsl(30,96%,48%)] dark:text-[hsl(38,95%,64%)]">
                  Chai & Code Mentor
                </div>
              </div>

              <h2 className="mt-6 font-display text-2xl font-bold tracking-tight text-text">
                Hitesh Choudhary
              </h2>
              <p className="mt-1 font-display text-sm font-medium text-[hsl(30,96%,48%)] dark:text-[hsl(38,95%,64%)]">
                Chai, code, and career mentorship
              </p>
              <p className="mt-4 text-sm leading-relaxed text-muted">
                Learn how to approach DSA, master Javascript/React, map out your career, or break down complex concepts into simple analogies. Responds in Hinglish with practical, encouraging guidance—and deadpan sarcasm for shortcut requests.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {["React", "JavaScript", "DSA Roadmap", "Career Mentor", "Hinglish"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-surface2 px-2.5 py-1 text-[11px] font-medium text-muted border border-border/40"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-border/40">
              <button
                onClick={() => onStartChat("hitesh")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[hsl(30,96%,48%)] to-[hsl(22,88%,42%)] py-3.5 text-sm font-semibold text-white shadow-md transition-all group-hover:shadow-[hsl(30,96%,48%)]/20 group-hover:brightness-110 active:scale-[0.98]"
              >
                Chat with Hitesh
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Piyush Card */}
          <div className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border/60 bg-surface/40 p-8 shadow-premium transition-all duration-300 hover:-translate-y-1 hover:border-[hsl(217,91%,55%)]/50 hover:bg-surface/60 dark:shadow-premium-dark dark:hover:bg-surface/30">
            <div className="absolute top-0 right-0 h-40 w-40 translate-x-10 -translate-y-10 rounded-full bg-[hsl(217,91%,55%)]/5 blur-3xl transition-opacity group-hover:opacity-100" />
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-[hsl(217,91%,55%)]/30 bg-surface2 shadow-md">
                  <Image
                    src="/piyush.png"
                    alt="Piyush Garg"
                    fill
                    className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="rounded-full bg-[hsl(217,91%,55%)]/10 px-3 py-1 text-xs font-semibold text-[hsl(217,91%,55%)] dark:text-[hsl(213,94%,73%)]">
                  Systems Architect
                </div>
              </div>

              <h2 className="mt-6 font-display text-2xl font-bold tracking-tight text-text">
                Piyush Garg
              </h2>
              <p className="mt-1 font-display text-sm font-medium text-[hsl(217,91%,55%)] dark:text-[hsl(213,94%,73%)]">
                Systems, APIs, and production deployment
              </p>
              <p className="mt-4 text-sm leading-relaxed text-muted">
                Dive deep into clean API structuring in Node.js, system architecture, database design, Docker files, WebRTC, and DevOps deployment pipelines. Responds with comprehensive code blocks and systematic developer workflows.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {["Node.js", "Docker", "WebRTC", "DevOps", "System Design", "APIs"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-surface2 px-2.5 py-1 text-[11px] font-medium text-muted border border-border/40"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-border/40">
              <button
                onClick={() => onStartChat("piyush")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[hsl(217,91%,55%)] to-[hsl(217,80%,44%)] py-3.5 text-sm font-semibold text-white shadow-md transition-all group-hover:shadow-[hsl(217,91%,55%)]/20 group-hover:brightness-110 active:scale-[0.98]"
              >
                Chat with Piyush
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section id="features" className="relative z-10 border-t border-border/40 bg-surface/10 py-24 backdrop-blur-sm">
        <div className="mx-auto max-w-5xl px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
              Engineered for High-Fidelity Simulation
            </h2>
            <p className="mt-4 text-muted">
              We focus on detail and design to bring you a realistic mentoring interface.
            </p>
          </div>

          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-border/40 bg-surface/30 p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-text">True-to-Life Style</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Fine-tuned personality parameters mirror teaching structures, specific code preferences, Hinglish phrases, and sarcasm markers.
              </p>
            </div>

            <div className="rounded-2xl border border-border/40 bg-surface/30 p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-500/10 text-zinc-500">
                <Zap className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-text">Context Summarization</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Background API services periodically compress older chat sequences to guarantee fast, low-latency, and cost-effective responses.
              </p>
            </div>

            <div className="rounded-2xl border border-border/40 bg-surface/30 p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-500/10 text-neutral-500">
                <Shield className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-text">Adaptive Visual Accents</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                The visual layout shifts color accents dynamically to map the instructor (warm amber for Hitesh, cool blue for Piyush) for natural presentations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 py-12 text-center text-xs text-muted">
        <p>© {new Date().getFullYear()} PersonaChat. Designed with premium Shadcn aesthetics.</p>
        <p className="mt-2 text-[10px] opacity-70">
          This is an AI simulation experiment demonstrating educational personas based on publicly observable teaching styles. Not affiliated with Hitesh Choudhary or Piyush Garg.
        </p>
      </footer>
    </div>
  );
}
