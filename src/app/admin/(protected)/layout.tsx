import React from "react";
import { redirect } from "next/navigation";
import { Layout as BaseLayout } from "@/components/refine-ui/layout/layout";
import { authProviderServer } from "@providers/auth-provider/auth-provider.server";

export default async function ProtectedLayout({
  children,
}: React.PropsWithChildren) {
  const { authenticated, redirectTo } = await authProviderServer.check();

  if (!authenticated) {
    redirect(redirectTo || "/admin/login");
  }

  return <BaseLayout>{children}</BaseLayout>;
}
