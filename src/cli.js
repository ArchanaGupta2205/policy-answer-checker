#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { checkAnswer } from "./checker.js";

const help = `Policy answer checker

Run it with two text files:
  node src/cli.js --reference policy.txt --answer answer.txt

Run the sample answers (needs GEMINI_API_KEY):
  npm run examples
`;

function valueAfter(flag) {
  const position = process.argv.indexOf(flag);
  return position === -1 ? undefined : process.argv[position + 1];
}

async function run() {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    console.log(help);
    return;
  }

  if (process.argv.includes("--examples")) {
    const policy = await readFile(new URL("../examples/policy.txt", import.meta.url), "utf8");
    const cases = JSON.parse(await readFile(new URL("../examples/cases.json", import.meta.url), "utf8"));
    for (const example of cases) {
      console.log(`\n=== ${example.name} ===`);
      console.log(JSON.stringify(await checkAnswer(policy, example.answer), null, 2));
    }
    return;
  }

  const policyPath = valueAfter("--reference");
  const answerPath = valueAfter("--answer");

  if (!policyPath || !answerPath) {
    throw new Error(`Please provide --reference and --answer.\n\n${help}`);
  }

  // Read both files, then send their text to the checker.
  const policy = await readFile(policyPath, "utf8");
  const answer = await readFile(answerPath, "utf8");
  const result = await checkAnswer(policy, answer);

  console.log(JSON.stringify(result, null, 2));
}

run().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
