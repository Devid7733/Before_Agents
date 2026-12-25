import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { AGENT_MODES, PASTE_TARGETS, TOPOLOGIES } from "./config";
import { buildGatekeeperPrompt } from "./gatekeeper-prompt";

// Approved rollout r2 (harness parity, rule-vs-skill boundary, hook adapter, 10 pinned full-folder upstream skills, required block-env-read hook).
// Hash full UTF-8 outputs to keep the fixture small.
it("preserves the r2 New Project prompt bytes across all 24 configurations", () => {
  const fingerprints: Record<string, string> = {};
  for (const topology of TOPOLOGIES) {
    for (const agentMode of AGENT_MODES) {
      for (const pasteTarget of PASTE_TARGETS) {
        const hash = createHash("sha256");
        for (const projectNotes of ["", "Static site for the team", "  Notes\r\n```md\n## Rules\n```  "]) {
          const options = { topology, agentMode, pasteTarget, projectNotes };
          const prompt = buildGatekeeperPrompt(options);
          expect(buildGatekeeperPrompt({ ...options, projectMode: "new" })).toBe(prompt);
          hash.update(prompt).update("\0");
        }
        fingerprints[[topology, agentMode, pasteTarget].join("/")] = hash.digest("hex");
      }
    }
  }
  expect(fingerprints).toMatchSnapshot();
});
