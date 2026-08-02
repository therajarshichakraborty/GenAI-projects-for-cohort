/** Extension 20 assertion smoke test suite verifying FileMemory SqliteMemory stores and OTEL trace exports */

import {
  FileMemory,
  FileSessionStore,
  SqliteMemory,
  SqliteSessionStore,
} from "@operon-sdk/memory";
import { traceToOtlp, exportTraceToOtlpHttp } from "@operon-sdk/otel";
import { RunTrace } from "@operon-sdk/core";
import * as fs from "node:fs/promises";

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`X FAILED: ${message}`);
    process.exit(1);
  }
}

async function runExtensionTests() {
  console.log("=== OPERON SDK EXTENSION SMOKE TEST (20 Assertions) ===");
  let passedCount = 0;

  const testDir = "./temp_smoke_test_files";
  await fs.mkdir(testDir, { recursive: true });

  {
    const fileMem = new FileMemory(`${testDir}/mem1.json`);
    await fileMem.set("k1", "val1");
    const val = await fileMem.get("k1");
    assert(val === "val1", "Assertion 1 failed: FileMemory set/get");
    passedCount++;
  }

  {
    const fileMem = new FileMemory(`${testDir}/mem2.json`);
    await fileMem.set("k2", "val2");
    await fileMem.delete("k2");
    const val = await fileMem.get("k2");
    assert(val === null, "Assertion 2 failed: FileMemory delete");
    passedCount++;
  }

  {
    const fileMem = new FileMemory(`${testDir}/mem3.json`);
    await fileMem.set("a", 1);
    await fileMem.set("b", 2);
    await fileMem.clear();
    const valA = await fileMem.get("a");
    assert(valA === null, "Assertion 3 failed: FileMemory clear");
    passedCount++;
  }

  {
    const fileSession = new FileSessionStore(`${testDir}/sessions`);
    await fileSession.saveSession({
      sessionId: "fs_100",
      messages: [{ role: "user", content: "Hello file session" }],
    });
    const loaded = await fileSession.loadSession("fs_100");
    assert(loaded !== null && loaded.messages[0].content === "Hello file session", "Assertion 4 failed: FileSessionStore save/load");
    passedCount++;
  }

  {
    const fileSession = new FileSessionStore(`${testDir}/sessions`);
    const loaded = await fileSession.loadSession("non_existent_id");
    assert(loaded === null, "Assertion 5 failed: FileSessionStore missing load");
    passedCount++;
  }

  {
    const sqliteMem = new SqliteMemory(`${testDir}/sq1.sqlite`);
    await sqliteMem.set("sq_key", { num: 42 });
    const val: any = await sqliteMem.get("sq_key");
    assert(val !== null && val.num === 42, "Assertion 6 failed: SqliteMemory set/get object");
    passedCount++;
  }

  {
    const sqliteMem = new SqliteMemory(`${testDir}/sq2.sqlite`);
    await sqliteMem.set("del_key", "tmp");
    await sqliteMem.delete("del_key");
    const val = await sqliteMem.get("del_key");
    assert(val === null, "Assertion 7 failed: SqliteMemory delete");
    passedCount++;
  }

  {
    const sqliteMem = new SqliteMemory(`${testDir}/sq3.sqlite`);
    await sqliteMem.set("x", "1");
    await sqliteMem.set("y", "2");
    await sqliteMem.clear();
    const valX = await sqliteMem.get("x");
    assert(valX === null, "Assertion 8 failed: SqliteMemory clear");
    passedCount++;
  }

  {
    const sqliteSession = new SqliteSessionStore(`${testDir}/sq_sess1.sqlite`);
    await sqliteSession.saveSession({
      sessionId: "sqs_1",
      messages: [{ role: "user", content: "SQLite session text" }],
    });
    const loaded = await sqliteSession.loadSession("sqs_1");
    assert(loaded !== null && loaded.messages[0].content === "SQLite session text", "Assertion 9 failed: SqliteSessionStore save/load");
    passedCount++;
  }

  {
    const sqliteSession = new SqliteSessionStore(`${testDir}/sq_sess2.sqlite`);
    const loaded = await sqliteSession.loadSession("missing_sq_session");
    assert(loaded === null, "Assertion 10 failed: SqliteSessionStore missing load");
    passedCount++;
  }

  const sampleTrace: RunTrace = {
    runId: "run_ot_123456789012345678901234567890",
    agentName: "OtelAgent",
    startTime: 1700000000000,
    endTime: 1700000005000,
    steps: [
      {
        stepIndex: 1,
        timestamp: 1700000001000,
        action: "model_call",
        details: { model: "gpt-4o", promptTokens: 15 },
        durationMs: 400,
      },
    ],
    totalTokens: { promptTokens: 15, completionTokens: 25, totalTokens: 40 },
    handoffs: [],
    status: "success",
  };

  {
    const otlpPayload: any = traceToOtlp(sampleTrace);
    const attrs = otlpPayload.resourceSpans[0].resource.attributes;
    const svcAttr = attrs.find((a: any) => a.key === "service.name");
    assert(svcAttr && svcAttr.value.stringValue === "operon-sdk", "Assertion 11 failed: OTEL service.name");
    passedCount++;
  }

  {
    const otlpPayload: any = traceToOtlp(sampleTrace);
    const attrs = otlpPayload.resourceSpans[0].resource.attributes;
    const agentAttr = attrs.find((a: any) => a.key === "agent.name");
    const runAttr = attrs.find((a: any) => a.key === "run.id");
    assert(agentAttr.value.stringValue === "OtelAgent" && runAttr.value.stringValue === sampleTrace.runId, "Assertion 12 failed: OTEL agent name & run id");
    passedCount++;
  }

  {
    const otlpPayload: any = traceToOtlp(sampleTrace);
    const spans = otlpPayload.resourceSpans[0].scopeSpans[0].spans;
    assert(spans.length === 1 && spans[0].name === "OtelAgent:model_call", "Assertion 13 failed: OTEL span name");
    passedCount++;
  }

  {
    const otlpPayload: any = traceToOtlp(sampleTrace);
    const spanAttrs = otlpPayload.resourceSpans[0].scopeSpans[0].spans[0].attributes;
    const hasOperonModel = spanAttrs.some((a: any) => a.key === "operon.model");
    assert(hasOperonModel, "Assertion 14 failed: OTEL operon attribute prefix");
    passedCount++;
  }

  {
    const otlpPayload: any = traceToOtlp(sampleTrace);
    const spanStatus = otlpPayload.resourceSpans[0].scopeSpans[0].spans[0].status;
    assert(spanStatus.code === 1, "Assertion 15 failed: OTEL success status code");
    passedCount++;
  }

  {
    const failedTrace: RunTrace = { ...sampleTrace, status: "failed", error: "Fatal error" };
    const otlpPayload: any = traceToOtlp(failedTrace);
    const spanStatus = otlpPayload.resourceSpans[0].scopeSpans[0].spans[0].status;
    assert(spanStatus.code === 2, "Assertion 16 failed: OTEL failed status code");
    passedCount++;
  }

  {
    const exported = await exportTraceToOtlpHttp(sampleTrace, "http://127.0.0.1:59999/non_existent_endpoint");
    assert(exported === false, "Assertion 17 failed: OTEL http export fallback");
    passedCount++;
  }

  {
    const fileMem = new FileMemory(`${testDir}/concurrent.json`);
    await Promise.all([fileMem.set("c1", 1), fileMem.set("c2", 2), fileMem.set("c3", 3)]);
    const c2 = await fileMem.get("c2");
    assert(c2 === 2, "Assertion 18 failed: Concurrent FileMemory set");
    passedCount++;
  }

  {
    const sqMem = new SqliteMemory(`${testDir}/sq_concurrent.sqlite`);
    await Promise.all([sqMem.set("s1", "a"), sqMem.set("s2", "b")]);
    const s1 = await sqMem.get("s1");
    assert(s1 === "a", "Assertion 19 failed: Concurrent SqliteMemory set");
    passedCount++;
  }

  {
    const sqMem = new SqliteMemory(`${testDir}/iso.sqlite`);
    const sqSess = new SqliteSessionStore(`${testDir}/iso.sqlite`);
    await sqMem.set("shared_key", "memory_val");
    await sqSess.saveSession({ sessionId: "shared_key", messages: [{ role: "user", content: "session_val" }] });
    const memVal = await sqMem.get("shared_key");
    const sessVal = await sqSess.loadSession("shared_key");
    assert(memVal === "memory_val" && sessVal?.messages[0].content === "session_val", "Assertion 20 failed: Memory & Session isolation");
    passedCount++;
  }

  try {
    await fs.rm(testDir, { recursive: true, force: true });
  } catch {}

  console.log(`\nSUCCESS: Passed ${passedCount}/20 extension assertions clean!`);
}

runExtensionTests().catch((err) => {
  console.error("Test runner threw error:", err);
  process.exit(1);
});
