import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SAANJH | Meaningful connections built on trust",
  description:
    "A calm, trust-first dating experience for people seeking meaningful long-term relationships.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
