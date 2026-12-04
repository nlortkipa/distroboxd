import type { Metadata, Viewport } from "next";
import { Geist_Mono, Hubot_Sans, Mona_Sans } from "next/font/google";
import "./globals.css";

// Mona Sans carries all reading text; its width axis gives the condensed cut
// used for headlines. Hubot Sans, its mechanical sibling, sets poster titles
// and numerals so the decorative wall never competes with the headline.
const monaSans = Mona_Sans({
  variable: "--font-mona",
  subsets: ["latin"],
  axes: ["wdth"],
});

const hubotSans = Hubot_Sans({
  variable: "--font-hubot",
  subsets: ["latin"],
  axes: ["wdth"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "Log, rate, and review every Linux distro you've hopped through.";

export const metadata: Metadata = {
  title: {
    default: "distroboxd: a diary for Linux distros",
    template: "%s | distroboxd",
  },
  description,
  openGraph: {
    title: "distroboxd",
    description,
    siteName: "distroboxd",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#090b0f",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${monaSans.variable} ${hubotSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
