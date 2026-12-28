import fs from "fs";
import path from "path";
import { cleanFilters } from "../src/lib/cafe-rules";
import { parseQueryRuleBased } from "../src/lib/nl-parser";

interface EvalCase {
  id: string;
  type: "nl" | "raw";
  query?: string;
  raw?: Record<string, unknown>;
  expect: Record<string, unknown>;
  minWarnings?: number;
  maxWarnings?: number;
}

const THRESHOLD = 0.9;
const filePath = path.resolve(process.cwd(), "evals/filter-eval.json");
const cases = JSON.parse(fs.readFileSync(filePath, "utf8")) as EvalCase[];

function arraysEqual(a: unknown[], b: unknown[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

function matchesExpected(
  actual: Record<string, unknown>,
  expected: Record<string, unknown>
): boolean {
  const actualKeys = Object.keys(actual).sort();
  const expectedKeys = Object.keys(expected).sort();
  if (!arraysEqual(actualKeys, expectedKeys)) return false;

  for (const key of expectedKeys) {
    const a = actual[key];
    const e = expected[key];
    if (Array.isArray(e)) {
      if (!Array.isArray(a) || !arraysEqual(a, e)) return false;
    } else if (a !== e) {
      return false;
    }
  }
  return true;
}

let passed = 0;
const failures: string[] = [];

for (const tc of cases) {
  const raw = tc.type === "nl" ? parseQueryRuleBased(tc.query ?? "") : tc.raw;
  const result = cleanFilters(raw);
  const filterOk = matchesExpected(result.filters as Record<string, unknown>, tc.expect);
  const warnMinOk = tc.minWarnings === undefined || result.warnings.length >= tc.minWarnings;
  const warnMaxOk = tc.maxWarnings === undefined || result.warnings.length <= tc.maxWarnings;

  if (filterOk && warnMinOk && warnMaxOk) {
    passed += 1;
  } else {
    failures.push(
      `${tc.id} (${tc.type}): expected ${JSON.stringify(tc.expect)}, got ${JSON.stringify(
        result.filters
      )} | warnings=${JSON.stringify(result.warnings)}`
    );
  }
}

const pct = (passed / cases.length) * 100;
console.log("Filter Validation & NL Parser Eval Summary");
console.log("------------------------------------------");
console.log(`Total cases : ${cases.length}`);
console.log(`Passed      : ${passed}/${cases.length} (${pct.toFixed(1)}%)`);
console.log(`Threshold   : ${(THRESHOLD * 100).toFixed(0)}%`);

if (failures.length > 0) {
  console.error("\nFailures:");
  for (const f of failures) console.error("  - " + f);
}

if (passed / cases.length < THRESHOLD) {
  console.error(`\nEval FAILED (${pct.toFixed(1)}% < ${THRESHOLD * 100}%).`);
  process.exit(1);
}
console.log(`\nEval PASSED (${pct.toFixed(1)}% >= ${THRESHOLD * 100}%).`);

