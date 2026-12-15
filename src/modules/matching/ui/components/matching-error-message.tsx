import { CircleAlertIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { settingsHref } from "@/components/workspace/workspace-routes"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import type { MatchingError } from "@/modules/matching/@types"
import { SEARCH_INPUT_EDITORS } from "@/modules/matching/constants/feed"

type MatchingErrorMessageProps = {
  error: MatchingError | "generic" | null
  className?: string
}

export function MatchingErrorMessage({ error, className }: MatchingErrorMessageProps) {
  const t = useTranslations("matching")
  if (error === null) return null

  return (
    <Alert
      variant="destructive"
      aria-live="polite"
      className={cn("rounded-md border-destructive/30 bg-destructive/5", className)}
    >
      <CircleAlertIcon />
      <AlertDescription className="text-destructive">
        <p>{t(`errors.${error}`)}</p>
        {error === "inputs_missing" ? (
          <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
            {SEARCH_INPUT_EDITORS.map((editor) => (
              <li key={editor.key}>
                <Link
                  href={settingsHref(editor.stage)}
                  className="rounded-md font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {t(`inputEditors.${editor.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </AlertDescription>
    </Alert>
  )
}
