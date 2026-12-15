import { useTranslations } from "next-intl"
import type { MatchSignal } from "@/modules/matching/@types"
import { SIGNAL_CODES } from "@/modules/matching/constants/feed"

type SignalCode = (typeof SIGNAL_CODES)[number]

function isKnownSignal(code: string): code is SignalCode {
  return (SIGNAL_CODES as readonly string[]).includes(code)
}

export function useSignalText() {
  const t = useTranslations("matching.signals")
  return (signal: MatchSignal) =>
    isKnownSignal(signal.code) ? t(signal.code, { detail: signal.detail ?? "" }) : t("other")
}
