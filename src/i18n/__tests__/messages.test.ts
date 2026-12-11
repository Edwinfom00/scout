import { createTranslator } from "next-intl"
import { describe, expect, it, vi } from "vitest"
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

  it("formats communication template tokens without treating them as message arguments", () => {
    const values = {
      recipientName: "{{recipient_name}}",
      companyName: "{{company_name}}",
      roleTitle: "{{role_title}}",
      myName: "{{my_name}}",
      myHeadline: "{{my_headline}}",
    }
    for (const [locale, messages] of [["en", en], ["fr", fr]] as const) {
      const onError = vi.fn()
      const t = createTranslator({ locale, messages, onError })
      const formatted = t("onboarding.autonomy.templates.variablesHint", values)
      expect(onError).not.toHaveBeenCalled()
      expect(formatted).toContain("{{recipient_name}}")
      expect(formatted).toContain("{{my_headline}}")
    }
  })
})
