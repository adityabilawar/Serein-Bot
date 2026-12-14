import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tech Job Apply",
  description: "Find and prepare internship and new-grad applications for CS students.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
