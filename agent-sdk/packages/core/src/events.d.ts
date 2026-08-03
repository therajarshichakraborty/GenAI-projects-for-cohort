/** Event emitter implementation for streaming runtime events in Operon SDK */
import { OperonEvent } from "./types.js";
export type EventListener = (event: OperonEvent) => void;
export declare class OperonEventEmitter {
    private listeners;
    on(listener: EventListener): () => void;
    emit(event: OperonEvent): void;
}
