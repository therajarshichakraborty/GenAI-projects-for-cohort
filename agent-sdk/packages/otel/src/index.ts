/** OpenTelemetry OTLP payload formatter and exporter for agent execution traces */

import { RunTrace } from "@operon-sdk/core";

export function traceToOtlp(trace: RunTrace): Record<string, unknown> {
  const resourceSpans = [
    {
      resource: {
        attributes: [
          { key: "service.name", value: { stringValue: "operon-sdk" } },
          { key: "agent.name", value: { stringValue: trace.agentName } },
          { key: "run.id", value: { stringValue: trace.runId } },
        ],
      },
      scopeSpans: [
        {
          scope: { name: "@operon-sdk/otel", version: "1.0.0" },
          spans: trace.steps.map((step) => ({
            traceId: trace.runId.replace(/[^a-f0-9]/gi, "0").padEnd(32, "0").substring(0, 32),
            spanId: `step_${step.stepIndex}`.padEnd(16, "0").substring(0, 16),
            name: `${trace.agentName}:${step.action}`,
            kind: 1,
            startTimeUnixNano: String(step.timestamp * 1000000),
            endTimeUnixNano: String((step.timestamp + step.durationMs) * 1000000),
            attributes: Object.entries(step.details).map(([k, v]) => ({
              key: `operon.${k}`,
              value: { stringValue: typeof v === "string" ? v : JSON.stringify(v) },
            })),
            status: { code: trace.status === "failed" ? 2 : 1 },
          })),
        },
      ],
    },
  ];

  return { resourceSpans };
}

export async function exportTraceToOtlpHttp(
  trace: RunTrace,
  endpointUrl: string = "http://localhost:4318/v1/traces"
): Promise<boolean> {
  const payload = traceToOtlp(trace);
  try {
    const res = await fetch(endpointUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}
