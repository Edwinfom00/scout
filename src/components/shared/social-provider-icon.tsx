import { FaGithub } from "react-icons/fa6"
import { FcGoogle } from "react-icons/fc"

const PROVIDER_ICONS = {
  google: FcGoogle,
  github: FaGithub,
} as const

export type SocialProviderIconName = keyof typeof PROVIDER_ICONS

type SocialProviderIconProps = {
  provider: SocialProviderIconName
  className?: string
  "data-icon"?: string
}

export function SocialProviderIcon({ provider, ...props }: SocialProviderIconProps) {
  const Icon = PROVIDER_ICONS[provider]
  return <Icon aria-hidden="true" {...props} />
}
