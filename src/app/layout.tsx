import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "TokenTuner — LLM cost calculator by Meterline",
  applicationName: "TokenTuner",
  openGraph: { title: "TokenTuner by Meterline", description: "Optimize your LLM spend. Keep the intelligence.", type: "website" },
  twitter: { card: "summary", title: "TokenTuner by Meterline", description: "Compare LLM costs across six providers." },
  description: "Compare monthly AI costs and estimate savings by workload.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <a className="sr-only focus:not-sr-only" href="#content">Skip to content</a>
        <nav className="brandbar" aria-label="Main">
          <Link href="/" className="wordmark"><span aria-hidden="true"><i/><i/><i/><i/></span>TokenTuner</Link>
          <span className="text-sm text-slate-300">by Meterline</span>
        </nav>
        <div id="content" className="grow">{children}</div>
        <footer className="px-4 py-8 text-center text-sm text-slate-600">TokenTuner · A Meterline project for the Credex assignment. Meterline is fictional.</footer>
      </body>
    </html>
  );
}
