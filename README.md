# Policy answer checker

A small Node.js CLI that breaks an answer into sentences, asks Gemini to assess each one against a reference policy, and prints JSON verdicts with explanations and short evidence quotes. It uses the Gemini REST API and Node's built-in `fetch`; no package install is required.

## Run

Use Node.js 18 or newer. Set a Gemini API key, then pass paths to two UTF-8 text files:

```powershell
$env:GEMINI_API_KEY = "your-key"
node src/cli.js --reference policy.txt --answer answer.txt
```

The CLI intentionally reads credentials from environment variables and does not load `.env`. `GEMINI_MODEL` can override the default model.

Try three sample answers with `npm run examples` (requires a key). Run offline tests with `npm test`.

## Verdicts

Each answer sentence receives one of `supported`, `partial`, `unsupported`, `contradicted`, or `off_topic`, with a short rationale and evidence excerpt. Overall is `supported` when every relevant claim is supported, `unsupported` when all relevant claims are unsupported or contradicted, and `mixed` otherwise. This is a plain JavaScript result state; LangGraph is unnecessary for this single model call per claim.

## Limits

Sentence splitting is deliberately simple and can split abbreviations or miss multiple claims in one long sentence. Gemini can miss implications, invent evidence, or misread a policy; treat this as triage, not a guarantee. A useful next change would be testing on a reviewed set of real policy and answer pairs and measuring false-supported results before relying on it in customer workflows.
