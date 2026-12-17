import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getCurrentUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Overlap", template: "%s · Overlap" },
  description: "Find copied passages across a class's submissions, privately and in seconds.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The theme lives on the User and is rendered here, on the server, as a
  // class on <html>. The first paint is already the right theme: no flash and
  // no localStorage. Logged-out pages are always light.
  const user = await getCurrentUser();
  const theme = user?.theme ?? "light";

  return (
    <html lang="en" className={cn(geistSans.variable, geistMono.variable, "h-full antialiased", theme === "dark" && "dark")}>
      <body className="min-h-full">
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
        <Toaster theme={theme} position="bottom-right" />
      </body>
    </html>
  );
}
