import type { Metadata } from "next";
import type { ReactNode } from "react";
import { brandFont } from "@/lib/fonts";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gomnitech Solutions LMS",
  description:
    "Training registration, entrance assessment and student portal for Gomnitech Solutions Ltd.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={brandFont.variable} data-scroll-behavior="smooth">
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
