/*
 * Two-letter segments at the root of the URL space belong to languages: the
 * public pages live under /en/ and /fr/, and a language added later must not
 * find an app page in its place. Reads the route folders of src/app and
 * reports every route whose first URL segment looks like a language code.
 */
import { readdirSync } from "node:fs";
import path from "node:path";

const LANGUAGE_CODE = /^[a-z]{2}$/i;
const ROUTE_GROUP = /^\(.*\)$/;
const NOT_IN_URL = /^(?:_|@)/;

export function urlSegmentsOf(folders) {
  return folders.filter(
    (folder) => !ROUTE_GROUP.test(folder) && !NOT_IN_URL.test(folder),
  );
}

export function findLanguageLikeRoutes(routes) {
  return routes
    .map((folders) => ({ folders, first: urlSegmentsOf(folders)[0] }))
    .filter(({ first }) => first !== undefined && LANGUAGE_CODE.test(first))
    .map(({ folders }) => folders.join("/"));
}

function routeFoldersUnder(directory, parents = []) {
  return readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const folders = [...parents, entry.name];
      return [
        folders,
        ...routeFoldersUnder(path.join(directory, entry.name), folders),
      ];
    });
}

export function runRoutesCheck({ directory, report = console.error }) {
  const offenders = findLanguageLikeRoutes(routeFoldersUnder(directory));
  if (offenders.length === 0) return 0;
  report(
    `These routes start with a segment named like a language code, which is reserved for languages:\n${offenders.join("\n")}`,
  );
  return 1;
}
