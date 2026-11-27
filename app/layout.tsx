import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MLH Hack Day 2026 — Official Competition Timer | SEUSL",
  description:
    "Broadcast-grade event countdown timer for MLH Hack Day 2026 at South Eastern University of Sri Lanka (SEUSL).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#03091F",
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
