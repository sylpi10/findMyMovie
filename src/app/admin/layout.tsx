import type { Metadata } from "next";
import React, { Suspense } from "react";
import { RefineContext } from "../_refine_context";

export const metadata: Metadata = {
  title: "Admin - Find My Movie",
  description: "Refine admin",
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
