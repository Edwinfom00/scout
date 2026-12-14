import { Suspense } from "react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { uploadRouter } from "@/app/api/uploadthing/file-router"
import { SETTINGS_EDIT_PARAM } from "@/components/workspace/workspace-routes"
import { UploadRouterConfig } from "@/lib/uploadthing/upload-router-config"
import { isEditableOnboardingStage } from "@/modules/onboarding/constants/journey"
import { SettingsSkeleton, SettingsView } from "@/modules/settings/ui/views/settings-view"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings")
  return { title: t("metadataTitle") }
}

async function SettingsContent({ searchParams }: Pick<PageProps<"/[locale]/settings">, "searchParams">) {
  const edit = (await searchParams)[SETTINGS_EDIT_PARAM]
  return <SettingsView initialStage={isEditableOnboardingStage(edit) ? edit : null} />
}

export default function SettingsPage({ searchParams }: PageProps<"/[locale]/settings">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <div className="flex flex-col">
        <Suspense>
          <UploadRouterConfig router={uploadRouter} />
        </Suspense>
        <Suspense fallback={<SettingsSkeleton />}>
          <SettingsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  )
}
