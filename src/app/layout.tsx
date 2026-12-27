import type { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { CookieConsent } from "@/components/analytics/cookie-consent";
import { CommandPalette } from "@/components/layout/command-palette";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://tathya.io";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Tathya — Independent AI-Assisted News Verification Platform",
    template: "%s | Tathya",
  },
  description:
    "Paste any news link or describe a rumor. Tathya cross-references IFCN fact-checkers, global news wires, and primary government gazettes to compute a transparent credibility score with full evidence trails.",
  applicationName: "Tathya",
  authors: [{ name: "Tathya Engineering & Research Team", url: siteUrl }],
  creator: "Tathya",
  publisher: "Tathya",
  keywords: [
    "Fact Check",
    "Fake News Detection",
    "News Verification",
    "Misinformation Countermeasure",
    "IFCN Fact Checkers",
    "Credibility Scoring",
    "Disinformation Intelligence",
  ],
  icons: {
    icon: [{ url: "/logo.svg", type: "image/svg+xml" }],
    apple: [{ url: "/logo.svg" }],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Tathya",
    title: "Tathya — Independent AI-Assisted News Verification Platform",
    description:
      "Verify news claims and viral social media rumors against an accredited hierarchy of IFCN fact-checkers, news wires, and primary records.",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: "Tathya Fact Verification & Credibility Scoring",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tathya — Sourced News Verification Platform",
    description:
      "Transparent credibility scores (0–100%) and two-column evidence trails (Supporting vs Contradicting) to fight viral disinformation.",
    images: ["/og-image.svg"],
    creator: "@tathya_io",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen font-sans bg-background text-foreground antialiased selection:bg-primary/20">
        <GoogleAnalytics gaId={gaId} />
        <ThemeProvider>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <CommandPalette />
          <CookieConsent />
        </ThemeProvider>
      </body>
    </html>
  );
}
