import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { OverviewLayout } from "@/modules/workspace/ui/components/overview-layout"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("workspace.overview")
  return { title: t("metadataTitle") }
}

export default async function OverviewPage() {
  const t = await getTranslations("workspace.overview")
  return <OverviewLayout title={t("title")} />
}
