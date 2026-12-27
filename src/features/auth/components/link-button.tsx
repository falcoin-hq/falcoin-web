import type * as React from "react";

export type LinkButtonProps = {
  onClick: () => void;
  children: React.ReactNode;
};

export function LinkButton({
  onClick,
  children,
}: LinkButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
    >
      {children}
    </button>
  );
}
