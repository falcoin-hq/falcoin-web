import { createElement } from "react";

export function render(html: string): unknown[] {
  // ruleid: no-inner-html
  const closed = <div dangerouslySetInnerHTML={{ __html: html }} />;
  // ruleid: no-inner-html
  const open = <section className="a" dangerouslySetInnerHTML={{ __html: html }}></section>;
  // ok: no-inner-html
  const text = <p>{html}</p>;
  // ruleid: no-inner-html
  const created = createElement("div", { dangerouslySetInnerHTML: { __html: html } });
  return [closed, open, text, created];
}

export function write(node: HTMLElement, html: string): void {
  // ruleid: no-inner-html
  node.innerHTML = html;
  // ruleid: no-inner-html
  node.insertAdjacentHTML("beforeend", html);
  // ok: no-inner-html
  node.textContent = html;
}
