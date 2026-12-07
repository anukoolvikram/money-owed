// Renders the iOS startup images in public/splash/ (light + dark per iPhone size).
// Uses Playwright's Chromium, already a dev dependency. Run: npx tsx scripts/make-splash.ts
import { chromium } from "@playwright/test";
import { SPLASH_SCREENS, splashFile, type SplashTheme } from "../src/lib/splash-screens";

const COLORS: Record<SplashTheme, { bg: string; text: string; logo: string; ink: string }> = {
  light: { bg: "#e4e8f1", text: "#15171c", logo: "#15171c", ink: "#ffffff" },
  dark: { bg: "#0e1015", text: "#eef0f5", logo: "#eef0f5", ink: "#111318" },
};

function html(theme: SplashTheme) {
  const c = COLORS[theme];
  return `<!DOCTYPE html><html><head><style>
    html,body{margin:0;height:100%}
    body{background:${c.bg};color:${c.text};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
      font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
    .logo{width:64px;height:64px;border-radius:50%;background:${c.logo};color:${c.ink};display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700}
    .name{font-size:20px;font-weight:600;letter-spacing:-0.01em}
  </style></head><body><div class="logo">₹</div><div class="name">Personal Ledger</div></body></html>`;
}

async function main() {
  const browser = await chromium.launch();
  for (const s of SPLASH_SCREENS) {
    for (const theme of ["light", "dark"] as const) {
      const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr });
      await page.setContent(html(theme));
      await page.screenshot({ path: `public${splashFile(s, theme)}` });
      await page.close();
    }
  }
  await browser.close();
  console.log(`Wrote ${SPLASH_SCREENS.length * 2} startup images to public/splash/`);
}

void main();
