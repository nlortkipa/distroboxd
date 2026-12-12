import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "distroboxd – Your Linux distro diary",
    template: "%s · distroboxd",
  },
  description:
    "Log the Linux distros you’ve tried, rate and review them, and discover what other Linux users are running.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#090a12",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body>{children}</body>
    </html>
  );
}
