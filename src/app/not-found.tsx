import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold">404</h1>
      <p lang="fr">Page introuvable</p>
      <p lang="en">Page not found</p>
      <Link href="/" className="underline">
        ← trouvemoiunfilm
      </Link>
    </main>
  );
}
