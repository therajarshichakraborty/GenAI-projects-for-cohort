/** OpenTelemetry OTLP payload formatter and exporter for agent execution traces */
import { RunTrace } from "@operon-sdk/core";
export declare function traceToOtlp(trace: RunTrace): Record<string, unknown>;
export declare function exportTraceToOtlpHttp(trace: RunTrace, endpointUrl?: string): Promise<boolean>;
