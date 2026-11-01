
import StarfieldBackground from "@/components/Starfield";
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner"
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Portfolio",
  description: "Personal Developer Portfolio & Showcase",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased font-sans")}
    >
      <body>
        <ThemeProvider>
          <Toaster richColors position="top-right" />
          {children}
          <StarfieldBackground />
        </ThemeProvider>
      </body>
    </html>
  );
}

