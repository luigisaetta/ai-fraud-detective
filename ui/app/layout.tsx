import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "AI Fraud Detective",
  description: "Local UI for the AI Fraud Detective workshop",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
