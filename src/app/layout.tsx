import type { Metadata } from "next";
import React, { Suspense } from "react";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "Next",
  description: "Next app",
  icons: {
    icon: "/favicon.ico",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>
        <Suspense>{children}</Suspense>
      </body>
    </html>
  );
}
