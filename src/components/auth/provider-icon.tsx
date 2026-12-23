import { MailIcon, WalletIcon } from "lucide-react";

import { GoogleIcon } from "@/components/auth/google-icon";
import type { AuthMethod } from "@/lib/auth/providers";

export function ProviderIcon({
  method,
  className = "size-4",
}: {
  method: AuthMethod;
  className?: string;
}) {
  switch (method) {
    case "google":
      return <GoogleIcon className={className} />;
    case "web3":
      return <WalletIcon className={className} />;
    case "email":
      return <MailIcon className={className} />;
  }
}
