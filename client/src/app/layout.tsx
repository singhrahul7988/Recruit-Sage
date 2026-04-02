import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Unified Placement Platform",
  description: "Campus Placement Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      {/* suppressHydrationWarning fixes the red overlay caused by extensions */}
      <body className="antialiased" suppressHydrationWarning={true}>
        {children}
      </body>
    </html>
  );
}
