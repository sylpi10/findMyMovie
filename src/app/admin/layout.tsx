import type { Metadata } from "next";
import React, { Suspense } from "react";
import { RefineContext } from "../_refine_context";

export const metadata: Metadata = {
  title: "Refine",
  description: "Refine admin",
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
    <Suspense>
      <RefineContext>{children}</RefineContext>
    </Suspense>
  );
}
