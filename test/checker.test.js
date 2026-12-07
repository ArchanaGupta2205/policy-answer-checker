import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { checkAnswer, splitClaims } from "../src/checker.js";
import { createGeminiJudge } from "../src/gemini.js";

const reference = "Returns are accepted within 30 days if unused and in original packaging. Sale items are final sale.";
const examples = JSON.parse(await readFile(new URL("../examples/cases.json", import.meta.url), "utf8"));

test("splits answer into individual sentence claims", () => {
  assert.deepEqual(splitClaims("First claim. Second claim!\nThird?"), ["First claim.", "Second claim!", "Third?"]);
});

test("three examples produce supported, unsupported, and mixed outcomes", async () => {
  const expected = { supported: "supported", unsupported: "unsupported", mixed: "mixed" };
  for (const example of examples) {
    const result = await checkAnswer(reference, example.answer, async ({ claim }) => {
      if (claim.includes("unused item") || claim.includes("original payment method") || claim.includes("return shipping")) {
        return { label: "supported", explanation: "Matches the policy.", evidence: "unused and in original packaging" };
      }
      if (claim.includes("60 days") || claim.includes("24 hours") || claim.includes("store credit")) {
        return { label: "contradicted", explanation: "The policy gives different terms.", evidence: "Sale items are final sale." };
      }
      return { label: "unsupported", explanation: "Not stated in the policy.", evidence: "" };
    });
    assert.equal(result.overall, expected[example.name], example.name);
    assert.ok(result.claims.length > 0);
    assert.ok(result.claims.every((claim) => claim.explanation && typeof claim.evidence === "string"));
  }
});

test("Gemini judge sends policy and claim, then parses structured JSON", async () => {
  let request;
  const judge = createGeminiJudge({ apiKey: "test-key", model: "test-model" });
  const verdict = await judgeWithMockFetch(judge, (url, options) => {
    request = { url, body: JSON.parse(options.body), headers: options.headers };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ label: "supported", explanation: "Stated directly.", evidence: "within 30 days" }) }] } }] }) };
  });
  assert.match(request.url, /test-model:generateContent/);
  assert.equal(request.headers["x-goog-api-key"], "test-key");
  assert.match(request.body.contents[0].parts[0].text, /REFERENCE DOCUMENT:/);
  assert.match(request.body.contents[0].parts[0].text, /ANSWER CLAIM:/);
  assert.equal(verdict.label, "supported");
});

async function judgeWithMockFetch(judge, responder) {
  const original = globalThis.fetch;
  globalThis.fetch = responder;
  try { return await judge({ reference, claim: "Unused items can be returned within 30 days." }); }
  finally { globalThis.fetch = original; }
}
