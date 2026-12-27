import { MailIcon, WalletIcon } from "lucide-react";
import type * as React from "react";

import { GoogleIcon } from "@/features/auth/components/google-icon";
import type { AuthMethod } from "@/lib/auth-methods";

export type ProviderIconProps = {
  method: AuthMethod;
  className?: string;
};

export function ProviderIcon({
  method,
  className = "size-4",
}: ProviderIconProps): React.JSX.Element {
  if (method === "google") return <GoogleIcon className={className} />;
  if (method === "web3") return <WalletIcon className={className} />;
  return <MailIcon className={className} />;
}
