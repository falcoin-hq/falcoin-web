import { Geist, Geist_Mono } from "next/font/google";

import { LocalEnvironmentOutline } from "@/components/layout/local-environment-outline";
import { Toaster } from "@/components/ui/sonner";

import "@/app/globals.css";

const sans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export function Document({
  lang,
  children,
}: {
  lang: string;
  children: React.ReactNode;
}) {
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
