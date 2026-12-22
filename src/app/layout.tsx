import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShrinkYourBills by Meterline: cut your LLM API bill",
  description:
    "See how much you could save on your LLM API bill: cheaper models, prompt caching and batch pricing, with every price sourced. A free tool from Meterline.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white text-zinc-900">
        <div className="border-b border-zinc-200">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
            <span className="text-lg font-bold tracking-tight">
              ShrinkYourBills<span className="font-normal text-zinc-600"> by Meterline</span>
            </span>
          </div>
        </div>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-zinc-200">
          <p className="mx-auto max-w-4xl px-4 py-6 text-sm text-zinc-600 sm:px-6">
            ShrinkYourBills is a free tool from Meterline. Savings are estimates from published list prices; test any
            cheaper model on your own prompts before switching.
          </p>
        </footer>
      </body>
    </html>
  );
}
