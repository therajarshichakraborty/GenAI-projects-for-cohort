"use client";

import { useState } from "react";
import LandingPage from "@/components/LandingPage";
import ChatWindow from "@/components/ChatWindow";
import type { PersonaId } from "@/lib/types";

export default function Home() {
  const [view, setView] = useState<"landing" | "chat">("landing");
  const [selectedPersona, setSelectedPersona] = useState<PersonaId>("hitesh");

  const startChat = (id: PersonaId) => {
    setSelectedPersona(id);
    setView("chat");
  };

  return view === "landing" ? (
    <LandingPage onStartChat={startChat} />
  ) : (
    <ChatWindow
      initialPersonaId={selectedPersona}
      onBackToLanding={() => setView("landing")}
    />
  );
}