import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { BookingProvider } from "@/context/booking-context";
import { FunnelDebugPanel } from "@/components/debug/FunnelDebugPanel";
import { BasketDebugPanel } from "@/components/debug/BasketDebugPanel";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Zero Booking Failure — Prototype",
  description: "Booking recovery flow prototype",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <BookingProvider>
          {children}
          <BasketDebugPanel />
          <FunnelDebugPanel />
        </BookingProvider>
      </body>
    </html>
  );
}
