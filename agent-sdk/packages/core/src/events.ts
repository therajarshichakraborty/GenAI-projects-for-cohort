/** Event emitter implementation for streaming runtime events in Operon SDK */

import { OperonEvent } from "./types.js";

export type EventListener = (event: OperonEvent) => void;

export class OperonEventEmitter {
  private listeners: EventListener[] = [];

  public on(listener: EventListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public emit(event: OperonEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (e) {}
    }
  }
}
