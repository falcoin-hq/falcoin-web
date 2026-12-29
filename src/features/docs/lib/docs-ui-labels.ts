/*
 * The labels fumadocs-ui shows around the documentation, taken from the
 * app's own messages so that both languages go through the same checks.
 */
import type { Translations } from "fumadocs-ui/i18n";

export const DOCS_UI_LABELS = {
  searchTrigger: "Search(search trigger)",
  searchDialog: "Search(search dialog)",
  openSearch: "Open Search(search trigger)(aria-label)",
  closeSearch: "Close Search(search dialog)(aria-label)",
  noResults: "No results found(search dialog)",
  searchFailed: "Search failed(search dialog)",
  onThisPage: "On this page(table of contents)",
  noHeadings: "No Headings(table of contents)",
  tableOfContents: "Table of Contents(inline table of contents)",
  nextPage: "Next Page(pagination)",
  previousPage: "Previous Page(pagination)",
  chooseLanguage: "Choose a language(language switcher)",
  language: "Language(language switcher)",
  openSidebar: "Open Sidebar(aria-label)",
  closeSidebar: "Close Sidebar(aria-label)",
  openSidebarButton: "Open Sidebar(sidebar)(aria-label)",
  closeSidebarButton: "Close Sidebar(sidebar)(aria-label)",
  collapseSidebar: "Collapse Sidebar(sidebar)(aria-label)",
  hideSidebar: "Hide Sidebar(sidebar)",
  showSidebar: "Show Sidebar(sidebar)",
  toggleMenu: "Toggle Menu(home layout header)(aria-label)",
  skipToContent: "Skip to Content(skip link)",
  copyAnchor: "Copy Anchor Link(heading anchor)(aria-label)",
  copiedAnchor: "Copied Anchor Link(heading anchor)(aria-label)",
  options: "Options(aria-label)",
} as const satisfies Record<string, keyof Translations>;

export type DocsUiLabel = keyof typeof DOCS_UI_LABELS;

const LABEL_NAMES = Object.keys(DOCS_UI_LABELS).filter(
  (name): name is DocsUiLabel => name in DOCS_UI_LABELS,
);

export function translateDocsUi(
  label: (name: DocsUiLabel) => string,
): Partial<Record<keyof Translations, string>> {
  return Object.fromEntries(
    LABEL_NAMES.map((name) => [DOCS_UI_LABELS[name], label(name)]),
  );
}
