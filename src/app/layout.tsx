import type { Metadata, Viewport } from "next";
import { publicEnv } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
  title: { default: "Nukkad — your shop on WhatsApp", template: "%s · Nukkad" },
  description: "Create a free online shop in 5 minutes. Share one link. Get orders and UPI payments on WhatsApp.",
};

export const viewport: Viewport = { themeColor: "#1a0f0a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
