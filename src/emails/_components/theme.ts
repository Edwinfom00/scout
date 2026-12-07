export const emailColors = {
  canvas: "#fbfaf7",
  card: "#ffffff",
  border: "#e6e2d9",
  ink: "#121212",
  body: "#3a3833",
  muted: "#8c877d",
  cream: "#f5f2ea",
  accent: "#2f6bff",
} as const

export const emailFonts = {
  sans: "Geist, Arial, Helvetica, sans-serif",
  code: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif",
} as const

export const emailCardShadow = [
  "0px 49px 19px 0px rgba(207,202,192,0.01)",
  "0px 27px 16px 0px rgba(207,202,192,0.05)",
  "0px 12px 12px 0px rgba(207,202,192,0.09)",
  "0px 3px 7px 0px rgba(207,202,192,0.1)",
].join(",")
