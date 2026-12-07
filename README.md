# Policy answer checker

This command line program checks an AI answer against a policy document. It sends each sentence to Gemini and prints whether the policy supports it.

## How the code works

1. `src/cli.js` reads the policy and answer files.
2. `src/checker.js` splits the answer into sentences.
3. The checker sends each sentence and the policy to Gemini.
4. Gemini returns a verdict, a short reason, and a policy quote. The CLI prints these as JSON.

## Run it

You need Node.js 18 or newer and a Gemini API key. In PowerShell, run:

```powershell
$env:GEMINI_API_KEY = "your-key"
node src/cli.js --reference examples/policy.txt --answer your-answer.txt
```

To try the three sample answers, run `npm run examples`. This also needs a Gemini API key. To run the tests without an API key, run `npm test`.

## Verdicts

- `supported`: the policy backs the whole sentence.
- `partial`: the policy backs only part of it.
- `unsupported`: the policy does not say.
- `contradicted`: the policy says the opposite.
- `off_topic`: it is not a relevant policy claim.

The overall result is `supported`, `unsupported`, or `mixed`.

## What can go wrong

Sentence splitting is simple, so one sentence containing several claims may be judged as a single claim. Gemini can also misunderstand the policy. I would next check the tool against a set of answers reviewed by a human and measure when it incorrectly says something is supported.
