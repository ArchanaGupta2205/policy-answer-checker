import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { checkAnswer, splitIntoClaims } from "../src/checker.js";

test("splits an answer into sentence-sized claims", () => {
  assert.deepEqual(splitIntoClaims("First claim. Second claim!"), [
    "First claim.",
    "Second claim!"
  ]);
});

test("sample answers produce supported, unsupported, and mixed results", async () => {
  const policy = await readFile(new URL("../examples/policy.txt", import.meta.url), "utf8");
  const examples = JSON.parse(await readFile(new URL("../examples/cases.json", import.meta.url), "utf8"));
  const expected = {
    supported: "supported",
    unsupported: "unsupported",
    mixed: "mixed"
  };

  // Replace the network call with a tiny predictable response for these tests.
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    const prompt = JSON.parse(options.body).contents[0].parts[0].text;
    const claim = prompt.split("ANSWER CLAIM:\n")[1];
    let label = "supported";
    if (/60 days|24 hours|store credit|prepaid shipping/i.test(claim)) label = "contradicted";
    const verdict = {
      label,
      explanation: label === "supported" ? "Matches the policy." : "The policy says otherwise.",
      evidence: label === "supported" ? "within 30 days" : "Sale items are final sale."
    };
    return {
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(verdict) }] } }] })
    };
  };

  try {
    for (const example of examples) {
      const result = await checkAnswer(policy, example.answer, { apiKey: "test-key" });
      assert.equal(result.overall, expected[example.name]);
      assert.ok(result.claims.every((claim) => claim.explanation && typeof claim.evidence === "string"));
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});
