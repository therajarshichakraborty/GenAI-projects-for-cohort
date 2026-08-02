/** Interactive logic and live agent simulator for Operon SDK documentation portal */

document.addEventListener("DOMContentLoaded", () => {
  const navLinks = document.querySelectorAll("nav a");
  const tabContents = document.querySelectorAll(".tab-content");

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetTab = link.getAttribute("data-tab");

      navLinks.forEach((l) => l.classList.remove("active"));
      tabContents.forEach((c) => c.classList.remove("active"));

      link.classList.add("active");
      const activeContent = document.getElementById(targetTab);
      if (activeContent) {
        activeContent.classList.add("active");
      }
    });
  });

  const runSimBtn = document.getElementById("run-sim-btn");
  const simOutput = document.getElementById("sim-output");

  if (runSimBtn && simOutput) {
    runSimBtn.addEventListener("click", async () => {
      simOutput.innerHTML = "Initializing Operon Agent Loop...\n";
      runSimBtn.disabled = true;

      const steps = [
        "[00:00.012] [RunStart] runId=run_89a712 agent=WeatherAssistant",
        "[00:00.045] [InputGuardrail] Passed policy: SanitizePrompt",
        "[00:00.210] [ModelCall] Prompt sent to OpenAI gpt-4o",
        "[00:00.580] [ToolStart] Executing get_weather args={ city: 'Tokyo' }",
        "[00:00.620] [ToolEnd] Result: { city: 'Tokyo', temp: '24C', condition: 'Sunny' }",
        "[00:00.890] [ModelCall] Final synthesis generating response",
        "[00:01.050] [OutputGuardrail] Passed policy: CensorSecrets",
        "[00:01.080] [RunComplete] Success! Tokens used: 142. Output: 'The current weather in Tokyo is 24°C and Sunny.'",
      ];

      for (const s of steps) {
        await new Promise((r) => setTimeout(r, 300));
        simOutput.innerHTML += `${s}\n`;
        simOutput.scrollTop = simOutput.scrollHeight;
      }

      runSimBtn.disabled = false;
    });
  }
});
