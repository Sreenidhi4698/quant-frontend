import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nexus Quant Terminal",
  description: "Algorithmic Market Intelligence",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}