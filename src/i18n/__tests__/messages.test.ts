import { describe, expect, it } from "vitest"
import en from "@/i18n/messages/en.json"
import fr from "@/i18n/messages/fr.json"
import { routing } from "@/i18n/routing"

type MessageTree = { [key: string]: string | MessageTree }

function keyPaths(tree: MessageTree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    return typeof value === "string" ? [path] : keyPaths(value, path)
  })
}

function placeholders(tree: MessageTree) {
  return Object.fromEntries(
    keyPaths(tree).map((path) => {
      const message = path.split(".").reduce<string | MessageTree>((node, key) => (node as MessageTree)[key], tree)
      return [path, [...String(message).matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()]
    }),
  )
}

describe("messages", () => {
  it("offers a catalog for every routed locale", () => {
    expect([...routing.locales].sort()).toEqual(["en", "fr"])
  })

  it("gives French every English key and no other", () => {
    expect(keyPaths(fr).sort()).toEqual(keyPaths(en).sort())
  })

  it("keeps the same placeholders in every translation", () => {
    expect(placeholders(fr)).toEqual(placeholders(en))
  })
})
