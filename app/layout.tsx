import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { StoreProvider } from "@/lib/store";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Click N GO — Quotation System",
  description: "Manage customers and quotations",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-[#0f1117]`}>
        <StoreProvider>
          <Sidebar />
          <main className="ml-60 min-h-screen p-8">
            {children}
          </main>
        </StoreProvider>
      </body>
    </html>
  );
}
