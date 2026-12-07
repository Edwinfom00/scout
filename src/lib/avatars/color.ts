const HEX_COLOR_PATTERN = /^#?([0-9a-f]{6})$/i

export function toHexColor(value: string): string | undefined {
  const match = HEX_COLOR_PATTERN.exec(value.trim())
  return match ? `#${match[1].toLowerCase()}` : undefined
}

function toChannels(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function toHexChannel(value: number): string {
  return Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, "0")
}

export function mixHex(from: string, to: string, amount: number): string {
  const start = toChannels(from)
  const end = toChannels(to)
  const channels = start.map((channel, index) => channel + (end[index] - channel) * amount)
  return `#${channels.map(toHexChannel).join("")}`
}

export function lighten(hex: string, amount: number): string {
  return mixHex(hex, "#ffffff", amount)
}

export function darken(hex: string, amount: number): string {
  return mixHex(hex, "#000000", amount)
}
