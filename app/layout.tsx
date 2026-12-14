import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenSource Wrapped — Your OpenSource Passport",
  description:
    "An interactive 3D engineering passport turning public GitHub contributions, pull requests, and cadence into a verifiable story.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
