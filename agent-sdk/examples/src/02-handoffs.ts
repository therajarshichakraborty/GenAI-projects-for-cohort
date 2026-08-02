/** Multi agent handoff example demonstrating delegation between specialized agents */

import { createAgent, createHandoffTool } from "@operon-sdk/core";
import { gemini } from "@operon-sdk/google";

const billingAgent = createAgent({
  name: "BillingAgent",
  instructions: "You handle refund requests and invoice queries.",
  model: gemini("gemini-2.5-flash"),
});

const triageAgent = createAgent({
  name: "TriageAgent",
  instructions: "Analyze customer request. If it involves billing, transfer to BillingAgent.",
  model: gemini("gemini-2.5-flash"),
  tools: {
    transfer_to_billing: createHandoffTool(billingAgent),
  },
});

console.log("Created multi-agent handoff pair:", triageAgent.name, "->", billingAgent.name);
