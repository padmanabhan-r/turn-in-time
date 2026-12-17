import type { Metadata } from "next";
import "./globals.css";
import { SessionProvider } from "@/lib/session/SessionProvider";

export const metadata: Metadata = {
  title: "Turn In Time",
  description: "Type a few initials, choose a reply in your own words, and hear it spoken.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
