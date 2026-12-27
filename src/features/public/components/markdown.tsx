import type * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export type MarkdownProps = { source: string };

export function Markdown({ source }: MarkdownProps): React.JSX.Element {
  return (
    <div className="prose-falcoin space-y-4 text-sm leading-relaxed">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{source}</ReactMarkdown>
    </div>
  );
}
