"use client"

import { ChartNoAxesColumnIcon, SparklesIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { WorkspacePanelDialog } from "@/modules/matching/ui/components/workspace-panel-dialog"

export function StatisticsDialog({ children }: { children: React.ReactNode }) {
  const t = useTranslations("matching")
  return (
    <WorkspacePanelDialog panel="statistics" title={t("statistics.title")} description={t("insights.description")} icon={<ChartNoAxesColumnIcon />}>
      {children}
    </WorkspacePanelDialog>
  )
}

export function LearnedDialog({ children }: { children: React.ReactNode }) {
  const t = useTranslations("matching")
  return (
    <WorkspacePanelDialog panel="learned" title={t("learned.title")} description={t("learned.description")} icon={<SparklesIcon />}>
      {children}
    </WorkspacePanelDialog>
  )
}
