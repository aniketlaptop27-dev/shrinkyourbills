import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShrinkYourBills: cut your LLM API bill",
  description:
    "See how much you could save on your LLM API bill: cheaper models, prompt caching and batch pricing, with every price sourced.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-zinc-900">{children}</body>
    </html>
  );
}
