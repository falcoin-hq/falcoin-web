// Fails when French appears outside the files allowed to hold it: the French
// messages and the French documents. Accented letters and French typography
// are the signal; French without accents is left to review.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const ALLOWED = [
  /^messages\/fr\.json$/,
  /^docs\/fr\//,
  /^LICENSE$/,
  /^pnpm-lock\.yaml$/,
];
const FRENCH =
  /[\u00e0\u00e2\u00e7\u00e8-\u00eb\u00ee\u00ef\u00f4\u00f9\u00fb\u00fc\u00ff\u0153\u00e6\u00c0\u00c2\u00c7\u00c8-\u00cb\u00ce\u00cf\u00d4\u00d9\u00db\u00dc\u0178\u0152\u00c6\u00ab\u00bb]/;
const LANGUAGE_NAMES = /"Fran\u00e7ais"/g;

const tracked = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard"],
  {
    encoding: "utf8",
  },
)
  .split("\n")
  .filter(Boolean)
  .filter((file) => !ALLOWED.some((pattern) => pattern.test(file)))
  .filter((file) => /\.(ts|tsx|mjs|js|json|md|css|yml|yaml)$/.test(file));

const offenders = [];
for (const file of tracked) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, index) => {
    if (FRENCH.test(line.replace(LANGUAGE_NAMES, ""))) {
      offenders.push(`${file}:${index + 1}: ${line.trim().slice(0, 100)}`);
    }
  });
}

if (offenders.length > 0) {
  console.error("French outside the French files:\n" + offenders.join("\n"));
  process.exit(1);
}
