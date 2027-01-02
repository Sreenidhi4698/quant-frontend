import "./globals.css";
import type { Metadata } from "next";
import { Manrope, JetBrains_Mono } from "next/font/google";
import Nav from "./components/Nav";

const sans = Manrope({
  subsets: ["latin"], variable: "--font-sans", weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin"], variable: "--font-mono", weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nexus: a stock predictor that explains itself",
  description: "Predicts where Indian share prices will end the next day, explains why in plain words, and checks itself every evening.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth"
          className={`${sans.variable} ${mono.variable}`}>
      <body className="antialiased font-sans min-h-screen">
        <Nav />
        <main className="lg:pl-[212px] pb-20 lg:pb-0">{children}</main>
      </body>
    </html>
  );
}
