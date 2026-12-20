import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { DotNetAiWidget } from "@/components/DotNetAiWidget";

const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TravelMate — Bangladesh Travel & Group Trips",
  description: "Book a ride or find people heading your way across Bangladesh.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full bg-white text-[#102e2e] antialiased">
        <AuthProvider>
          {children}
          <DotNetAiWidget />
        </AuthProvider>
      </body>
    </html>
  );
}
