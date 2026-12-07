const LABELS = new Set(["supported", "partial", "unsupported", "contradicted", "off_topic"]);

/** Split an answer into sentence-sized units. The model is responsible for atomic claim review. */
export function splitClaims(answer) {
  return answer
    .split(/(?<=[.!?])\s+|\n+/u)
    .map((text) => text.trim())
    .filter(Boolean);
}

/** Build a small, inspectable result state. `judge` is injected so callers can test without an API. */
export async function checkAnswer(reference, answer, judge) {
  if (!reference?.trim()) throw new Error("Reference text is required.");
  if (!answer?.trim()) throw new Error("Answer text is required.");

  const claims = splitClaims(answer);
  const results = await Promise.all(claims.map(async (claim) => {
    const verdict = await judge({ reference, claim });
    if (!LABELS.has(verdict.label)) throw new Error(`Invalid verdict label: ${verdict.label}`);
    return { claim, ...verdict };
  }));

  const relevant = results.filter(({ label }) => label !== "off_topic");
  const overall = relevant.length === 0 ? "off_topic"
    : relevant.every(({ label }) => label === "supported") ? "supported"
      : relevant.every(({ label }) => ["unsupported", "contradicted"].includes(label)) ? "unsupported"
        : "mixed";

  return { overall, claims: results };
}
