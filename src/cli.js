#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { checkAnswer } from "./checker.js";
import { createGeminiJudge } from "./gemini.js";

function parseArgs(args) {
  const options = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--reference") options.reference = args[++i];
    else if (args[i] === "--answer") options.answer = args[++i];
    else if (args[i] === "--examples") options.examples = true;
    else if (args[i] === "--help" || args[i] === "-h") options.help = true;
    else throw new Error(`Unknown option: ${args[i]}`);
  }
  return options;
}

const help = `Policy answer checker\n\nUsage:\n  node src/cli.js --reference policy.txt --answer answer.txt\n  npm run examples  (requires GEMINI_API_KEY)\n`;

try {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) { console.log(help); process.exit(0); }
  const judge = createGeminiJudge();
  if (options.examples) {
    const [reference, cases] = await Promise.all([
      readFile(new URL("../examples/policy.txt", import.meta.url), "utf8"),
      readFile(new URL("../examples/cases.json", import.meta.url), "utf8").then(JSON.parse)
    ]);
    for (const example of cases) {
      console.log(`\n=== ${example.name} ===`);
      console.log(JSON.stringify(await checkAnswer(reference, example.answer, judge), null, 2));
    }
  } else {
    if (!options.reference || !options.answer) throw new Error("Both --reference and --answer are required.\n\n" + help);
    const [reference, answer] = await Promise.all([
      readFile(options.reference, "utf8"), readFile(options.answer, "utf8")
    ]);
    console.log(JSON.stringify(await checkAnswer(reference, answer, judge), null, 2));
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
