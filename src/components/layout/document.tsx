import { Geist, Geist_Mono as GeistMono } from "next/font/google";
import type * as React from "react";

import { LocalEnvironmentOutline } from "@/components/layout/local-environment-outline";
import { Toaster } from "@/components/ui/sonner";

const sans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const mono = GeistMono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export type DocumentProps = {
  lang: string;
  children: React.ReactNode;
};

export function Document({ lang, children }: DocumentProps): React.JSX.Element {
  return (
    <html
      lang={lang}
      className={`${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <LocalEnvironmentOutline />
        {children}
        <Toaster position="bottom-right" closeButton richColors />
      </body>
    </html>
  );
}
