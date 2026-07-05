import type { Persona, PersonaId } from "../types";
import { hiteshPersona } from "./HC";
import { piyushPersona } from "./PG";

export const personas: Record<PersonaId, Persona> = {
  hitesh: hiteshPersona,
  piyush: piyushPersona,
};

export const personaList: Persona[] = Object.values(personas);

export function getPersona(id: PersonaId): Persona {
  return personas[id];
}
