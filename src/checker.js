// This file has two jobs:
// 1. Split the answer into sentences.
// 2. Ask Gemini whether each sentence matches the policy.

const ALLOWED_VERDICTS = [
  "supported",
  "partial",
  "unsupported",
  "contradicted",
  "off_topic"
];

export function splitIntoClaims(answer) {
  return answer
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

async function checkOneClaim(policy, claim, apiKey, model) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `Compare the answer claim with the policy below.
Use only the policy. If it does not clearly support the claim, do not mark it supported.

Return JSON with these fields:
- label: supported, partial, unsupported, contradicted, or off_topic
- explanation: a short reason
- evidence: a short quote from the policy, or an empty string

POLICY:
${policy}

ANSWER CLAIM:
${claim}`
        }]
      }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0
      }
    })
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || `Gemini request failed (${response.status})`);
  }

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini did not return a verdict.");

  const verdict = JSON.parse(text);
  if (!ALLOWED_VERDICTS.includes(verdict.label)) {
    throw new Error(`Gemini returned an unknown verdict: ${verdict.label}`);
  }
  return verdict;
}

export async function checkAnswer(policy, answer, options = {}) {
  const apiKey = options.apiKey || process.env.GEMINI_API_KEY;
  const model = options.model || process.env.GEMINI_MODEL || "gemini-2.5-flash";
  if (!apiKey) throw new Error("Set GEMINI_API_KEY before running the checker.");
  if (!policy.trim()) throw new Error("The policy file is empty.");
  if (!answer.trim()) throw new Error("The answer file is empty.");

  const claims = splitIntoClaims(answer);
  const results = [];

  // Check one sentence at a time so each result is easy to follow.
  for (const claim of claims) {
    const verdict = await checkOneClaim(policy, claim, apiKey, model);
    results.push({ claim, ...verdict });
  }

  const allSupported = results.every((result) => result.label === "supported");
  const allUnsupported = results.every((result) =>
    ["unsupported", "contradicted"].includes(result.label)
  );

  return {
    overall: allSupported ? "supported" : allUnsupported ? "unsupported" : "mixed",
    claims: results
  };
}
