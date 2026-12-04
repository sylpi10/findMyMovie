import { redirect } from "next/navigation";
import { UpdatePasswordForm } from "@/components/refine-ui/form/update-password-form";
import { authProviderServer } from "@providers/auth-provider/auth-provider.server";

// Reached from the reset email (via /admin/auth/callback), which logs the user
// in with a recovery session. Without a session, the reset link was invalid.
export default async function UpdatePassword() {
  const { authenticated } = await authProviderServer.check();

  if (!authenticated) {
    redirect("/admin/forgot-password");
  }

  return <UpdatePasswordForm />;
}
