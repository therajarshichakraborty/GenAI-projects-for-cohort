import type { Persona, PersonaId } from "@/lib/types";

interface PersonaSwitcherProps {
  personas: Persona[];
  activeId: PersonaId;
  onSwitch: (id: PersonaId) => void;
  disabled?: boolean;
}

export default function PersonaSwitcher({
  personas,
  activeId,
  onSwitch,
  disabled,
}: PersonaSwitcherProps) {
  return (
    <div
      role="tablist"
      aria-label="Choose a persona"
      className="inline-flex gap-1 rounded-full border border-border bg-surface2 p-1 shadow-sm"
    >
      {personas.map((persona) => {
        const isActive = persona.id === activeId;
        return (
          <button
            key={persona.id}
            role="tab"
            aria-selected={isActive}
            disabled={disabled}
            onClick={() => onSwitch(persona.id)}
            className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
              isActive
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted hover:bg-surface hover:text-text"
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full font-display text-[10px] font-semibold transition-colors duration-200 ${
                isActive ? "bg-accent-foreground/20 text-accent-foreground" : "bg-surface text-muted"
              }`}
              aria-hidden="true"
            >
              {persona.initials}
            </span>
            {persona.name.split(" ")[0]}
          </button>
        );
      })}
    </div>
  );
}