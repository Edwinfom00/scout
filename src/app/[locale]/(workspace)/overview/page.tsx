import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("workspace.overview")
  return { title: t("metadataTitle") }
}

export default async function OverviewPage() {
  const t = await getTranslations("workspace.overview")
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="sr-only">{t("title")}</h1>
    </main>
  )
}
