import Link from "next/link";
import { notFound } from "next/navigation";

import { getDictionary, isLocale } from "@/i18n";
import { Button } from "@/components/ui/button";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <section className="flex flex-col items-center gap-6 py-16 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{dict.home.title}</h1>
      <p className="text-muted-foreground max-w-xl text-lg">{dict.home.subtitle}</p>
      <Button asChild size="lg">
        <Link href={`/${locale}/quiz`}>{dict.home.start}</Link>
      </Button>
    </section>
  );
}
