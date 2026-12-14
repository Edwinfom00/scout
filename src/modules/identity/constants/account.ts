export const ACCOUNT_MEDIA_KINDS = ["avatar", "cover"] as const

export const ACCOUNT_MEDIA_ROUTES = {
  avatar: "accountAvatar",
  cover: "accountCover",
} as const

export const ACCOUNT_MEDIA_LIMITS = {
  avatar: { maxFileSize: "4MB", maxFileCount: 1 },
  cover: { maxFileSize: "8MB", maxFileCount: 1 },
} as const

export const ACCOUNT_MEDIA_ACCEPT = "image/png,image/jpeg,image/webp"

export const ACCOUNT_NAME_ERRORS = ["invalid_input", "unauthenticated", "generic"] as const

export const ACCOUNT_NAME_FIELDS = {
  firstName: "firstName",
  lastName: "lastName",
} as const
