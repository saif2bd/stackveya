import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted Plus Jakarta Sans (SIL Open Font License, see fonts/OFL-PlusJakartaSans.txt):
// no request to Google Fonts at build or run time.
const jakarta = localFont({
  src: [{ path: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2", weight: "200 800", style: "normal" }],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "StackVeya — Learn the Tools. Understand the Code. Build with Confidence.", template: "%s · StackVeya" },
  description: "A guided full-stack website development learning platform for university students: ten development stages, a tool library, practical activities and a PBL project workspace.",
};

export const viewport: Viewport = { themeColor: "#F4EEE7" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={jakarta.variable}><body>{children}</body></html>;
}
