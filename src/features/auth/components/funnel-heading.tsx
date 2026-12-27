import type * as React from "react";

export type FunnelHeadingProps = { title: string; lead: string };

export function FunnelHeading({
  title,
  lead,
}: FunnelHeadingProps): React.JSX.Element {
  return (
    <div className="space-y-2">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        {title}
      </h1>
      <p className="text-muted-foreground">{lead}</p>
    </div>
  );
}
