// iPhone screen sizes for iOS home-screen startup images (apple-touch-startup-image).
// iOS shows the matching image the instant the app icon is tapped, before any
// network request, so the app never opens on a blank (black in dark mode) screen.
// Regenerate the PNGs with: npx tsx scripts/make-splash.ts
export const SPLASH_SCREENS = [
  { w: 393, h: 852, dpr: 3 }, // iPhone 16 (also 14 Pro, 15, 15 Pro). Add more sizes here if needed.
] as const;

export type SplashTheme = "light" | "dark";

export function splashFile(s: { w: number; h: number; dpr: number }, theme: SplashTheme) {
  return `/splash/${s.w * s.dpr}x${s.h * s.dpr}-${theme}.png`;
}

/** Entries for Next's metadata.appleWebApp.startupImage. */
export function splashStartupImages() {
  return SPLASH_SCREENS.flatMap((s) =>
    (["light", "dark"] as const).map((theme) => ({
      url: splashFile(s, theme),
      media: `(device-width: ${s.w}px) and (device-height: ${s.h}px) and (-webkit-device-pixel-ratio: ${s.dpr}) and (orientation: portrait) and (prefers-color-scheme: ${theme})`,
    })),
  );
}
