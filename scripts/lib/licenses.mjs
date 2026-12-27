/*
 * The licenses of the production dependencies: only permissive ones, alone
 * or combined, so that the license of the app can still change later. An
 * SPDX expression passes when every license joined by AND is allowed and at
 * least one side of each OR is. Anything else needs an entry, with its reason,
 * in scripts/license-exceptions.json, and an entry that matches nothing fails
 * too, so the list never outlives its packages.
 */
const ALLOWED_LICENSES = new Set([
  "MIT",
  "ISC",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "Apache-2.0",
  "0BSD",
  "BlueOak-1.0.0",
]);

const TOKEN = /\(|\)|[^\s()]+/g;

function parseExpression(tokens) {
  let isAllowed = parseConjunction(tokens);
  while (tokens[0]?.toUpperCase() === "OR") {
    tokens.shift();
    const isOtherAllowed = parseConjunction(tokens);
    isAllowed = isAllowed || isOtherAllowed;
  }
  return isAllowed;
}

function parseConjunction(tokens) {
  let isAllowed = parseTerm(tokens);
  while (tokens[0]?.toUpperCase() === "AND") {
    tokens.shift();
    const isOtherAllowed = parseTerm(tokens);
    isAllowed = isAllowed && isOtherAllowed;
  }
  return isAllowed;
}

function parseTerm(tokens) {
  const token = tokens.shift();
  if (token === "(") {
    const isAllowed = parseExpression(tokens);
    if (tokens.shift() !== ")") throw new Error("unbalanced parentheses");
    return isAllowed;
  }
  if (token === undefined || token === ")" || /^(AND|OR|WITH)$/i.test(token)) {
    throw new Error("a license is missing");
  }
  if (tokens[0]?.toUpperCase() === "WITH") {
    tokens.splice(0, 2);
    return false;
  }
  return ALLOWED_LICENSES.has(token);
}

export function isPermissive(expression) {
  const tokens = String(expression).match(TOKEN) ?? [];
  try {
    const isAllowed = parseExpression(tokens);
    return tokens.length === 0 && isAllowed;
  } catch {
    return false;
  }
}

export function packagesOf(report) {
  return Object.values(report)
    .flat()
    .flatMap(({ name, versions, license }) =>
      versions.map((version) => ({ name, version, license })),
    );
}

function namePattern(name) {
  const escaped = name.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped.replaceAll("*", ".*")}$`);
}

function matches(exception, dependency) {
  return (
    exception.license === dependency.license &&
    namePattern(exception.package).test(dependency.name)
  );
}

function checkException(exception) {
  const isComplete = ["package", "license", "reason"].every(
    (key) => typeof exception[key] === "string" && exception[key].trim() !== "",
  );
  return isComplete
    ? []
    : [
        `the exception ${JSON.stringify(exception)} needs a package, a license and a reason`,
      ];
}

export function checkLicenses({ packages, exceptions }) {
  const problems = exceptions.flatMap(checkException);
  for (const dependency of packages) {
    if (isPermissive(dependency.license)) continue;
    if (exceptions.some((exception) => matches(exception, dependency)))
      continue;
    problems.push(
      `${dependency.name}@${dependency.version} is under ${dependency.license}, which is not allowed`,
    );
  }
  for (const exception of exceptions) {
    if (!packages.some((dependency) => matches(exception, dependency))) {
      problems.push(
        `the exception for ${exception.package} (${exception.license}) matches no production dependency: remove it`,
      );
    }
  }
  return problems;
}

export function runLicensesCheck({
  report,
  exceptions,
  log = console.log,
  reportProblems = console.error,
}) {
  const packages = packagesOf(report);
  const problems = checkLicenses({ packages, exceptions });
  if (problems.length > 0) {
    reportProblems(`The license check failed:\n${problems.join("\n")}`);
    return 1;
  }
  log(`[licenses] ${packages.length} production packages, all allowed`);
  return 0;
}
