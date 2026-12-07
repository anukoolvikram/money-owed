import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Outfit } from "next/font/google";
import "./globals.css";
import { splashStartupImages } from "@/lib/splash-screens";
import { THEME_BG } from "@/lib/theme";

const outfit = Outfit({ subsets: ["latin"], display: "swap", variable: "--font-outfit" });

export const metadata: Metadata = {
  title: { default: "Personal Ledger", template: "%s · Personal Ledger" },
  description: "Private expense, budget and IOU tracker.",
  applicationName: "Personal Ledger",
  manifest: "/manifest.webmanifest",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Ledger", statusBarStyle: "default", startupImage: splashStartupImages() },
  icons: { apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

// Status-bar colour follows the saved theme (cookie), or the phone's setting for "system".
export async function generateViewport(): Promise<Viewport> {
  const theme = (await cookies()).get("ledger_theme")?.value;
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor:
      theme === "light" || theme === "dark"
        ? THEME_BG[theme]
        : [
            { media: "(prefers-color-scheme: light)", color: THEME_BG.light },
            { media: "(prefers-color-scheme: dark)", color: THEME_BG.dark },
          ],
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get("ledger_theme")?.value;
  const dataTheme = theme === "light" || theme === "dark" ? theme : undefined;
  return (
    <html lang="en-IN" data-theme={dataTheme} className={`${outfit.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
