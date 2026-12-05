import { SignInForm } from "@/components/refine-ui/form/sign-in-form";
import { authProviderServer } from "@providers/auth-provider/auth-provider.server";
import { redirect } from "next/navigation";

// ?error=… codes set by other routes (e.g. /admin/auth/callback)
const NOTICES: Record<string, string> = {
  "lien-invalide":
    "Ce lien n'est plus valide (expiré ou déjà utilisé). Refaites une demande depuis « Mot de passe oublié ».",
};

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const { authenticated, redirectTo } = await authProviderServer.check();

  if (authenticated) {
    redirect(redirectTo || "/admin");
  }

  const { error } = await searchParams;
  const notice = typeof error === "string" ? NOTICES[error] : undefined;

  return <SignInForm notice={notice} />;
}
