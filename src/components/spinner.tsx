import { Loader2Icon } from "lucide-react";

import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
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
