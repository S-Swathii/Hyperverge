import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { AppLayout } from "@/components/app-layout";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: "Assessment Intelligence Engine",
  description: "AI-powered assessment generation for educators and recruiters",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <AppLayout>{children}</AppLayout>
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
