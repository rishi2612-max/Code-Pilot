import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodePilot — AI-Driven Interactive Project Builder",
  description:
    "Learn Data Science, Cloud, and AI/ML by building real projects with an AI mentor guiding you step-by-step. No more tutorial hell.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script src="https://cdn.jsdelivr.net/pyodide/v0.25.1/full/pyodide.js"></script>
      </head>

      <body className="h-screen flex flex-col overflow-hidden">{children}</body>
    </html>
  );
}
