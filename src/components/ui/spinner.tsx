import { Loader2Icon } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

export type SpinnerProps = { className?: string };

export function Spinner({ className }: SpinnerProps): React.JSX.Element {
  return (
    <div
      className={cn(
        "flex min-h-svh items-center justify-center text-muted-foreground",
        className,
      )}
      role="status"
      aria-busy="true"
    >
      <Loader2Icon className="size-6 animate-spin" aria-hidden />
    </div>
  );
}
