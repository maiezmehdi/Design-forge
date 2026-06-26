import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://designforge.app"),
  title: {
    default: "DesignForge — AI-native design system generator",
    template: "%s · DesignForge",
  },
  description:
    "From a brand brief to a fully documented, token-driven design system in under 10 minutes — synced bidirectionally with Figma.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
