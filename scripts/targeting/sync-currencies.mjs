import "dotenv/config"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { neon } from "@neondatabase/serverless"

const ISO_4217_URL =
  "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml"

const ISO_NAME_ALIASES = {
  "BONAIRE, SINT EUSTATIUS AND SABA": "BQ",
  "BRUNEI DARUSSALAM": "BN",
  "CONGO (THE)": "CG",
  "FALKLAND ISLANDS (THE) [MALVINAS]": "FK",
  "HOLY SEE (THE)": "VA",
  "KOREA (THE DEMOCRATIC PEOPLE’S REPUBLIC OF)": "KP",
  "KOREA (THE REPUBLIC OF)": "KR",
  "LAO PEOPLE’S DEMOCRATIC REPUBLIC (THE)": "LA",
  "RUSSIAN FEDERATION (THE)": "RU",
  "SAINT HELENA, ASCENSION AND TRISTAN DA CUNHA": "SH",
  "SYRIAN ARAB REPUBLIC": "SY",
  "TANZANIA, UNITED REPUBLIC OF": "TZ",
  "UNITED KINGDOM OF GREAT BRITAIN AND NORTHERN IRELAND (THE)": "GB",
  "UNITED STATES OF AMERICA (THE)": "US",
  "VIET NAM": "VN",
}

function nameKey(value) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .replace(/&/g, " AND ")
    .replace(/\bTHE\b/g, " ")
    .replace(/\bSAINT\b/g, "ST")
    .replace(/[^A-Z]+/g, " ")
    .trim()
}

function nameVariants(name) {
  const match = name.match(/^(.*?)\s*\((.*)\)\s*$/)
  return match ? [name, match[1], `${match[2]} ${match[1]}`] : [name]
}

function countryIndex() {
  const reference = JSON.parse(
    readFileSync(join(process.cwd(), "src", "modules", "geography", "data", "place-reference.json"), "utf8"),
  )
  const english = new Intl.DisplayNames(["en"], { type: "region" })
  const index = new Map()
  for (const [code, name] of reference.countries) {
    index.set(nameKey(name), code)
    const displayName = english.of(code)
    if (displayName && displayName !== code) index.set(nameKey(displayName), code)
  }
  return index
}

function tag(entry, name) {
  return entry.match(new RegExp(`<${name}(?: [^>]*)?>([\\s\\S]*?)</${name}>`))?.[1]?.trim() ?? null
}

function parseIso4217(xml) {
  const published = xml.match(/<ISO_4217 Pblshd="([^"]+)"/)?.[1]
  if (!published) throw new Error("The ISO 4217 list has no publication date")
  const index = countryIndex()
  const currencies = new Map()
  const unmatched = new Set()
  for (const [, entry] of xml.matchAll(/<CcyNtry>([\s\S]*?)<\/CcyNtry>/g)) {
    const code = tag(entry, "Ccy")
    const countryName = tag(entry, "CtryNm")
    if (!code || !countryName || /IsFund="true"/.test(entry) || countryName.startsWith("ZZ")) continue
    const countryCode =
      ISO_NAME_ALIASES[countryName] ?? nameVariants(countryName).map(nameKey).map((key) => index.get(key)).find(Boolean)
    if (!countryCode) {
      unmatched.add(countryName)
      continue
    }
    const minorUnits = Number.parseInt(tag(entry, "CcyMnrUnts") ?? "", 10)
    const current = currencies.get(code) ?? {
      code,
      name: tag(entry, "CcyNm"),
      numericCode: tag(entry, "CcyNbr"),
      minorUnits: Number.isInteger(minorUnits) ? minorUnits : null,
      countryCodes: new Set(),
    }
    current.countryCodes.add(countryCode)
    currencies.set(code, current)
  }
  return {
    published,
    unmatched: [...unmatched].sort(),
    currencies: [...currencies.values()]
      .map((currency) => ({ ...currency, countryCodes: [...currency.countryCodes].sort() }))
      .sort((a, b) => a.code.localeCompare(b.code)),
  }
}

async function main() {
  const dryRun = process.argv.includes("--dry-run")
  const databaseUrl = process.env.DATABASE_URL
  if (!dryRun && !databaseUrl) throw new Error("DATABASE_URL is not set")

  const response = await fetch(ISO_4217_URL, { headers: { accept: "application/xml" } })
  if (!response.ok) throw new Error(`The ISO 4217 list could not be fetched: HTTP ${response.status}`)
  const { published, currencies, unmatched } = parseIso4217(await response.text())
  if (currencies.length < 100) throw new Error(`Only ${currencies.length} currencies were parsed; nothing was written`)

  if (dryRun) {
    console.info(`Parsed ${currencies.length} currencies from the ISO 4217 list published ${published}; nothing was written.`)
    console.info(currencies.filter((currency) => ["EUR", "XAF", "USD"].includes(currency.code)))
    if (unmatched.length > 0) console.info(`Entries without a country: ${unmatched.join("; ")}`)
    return
  }

  const sql = neon(databaseUrl)
  await sql.transaction(
    currencies.map(
      (currency) => sql`
        insert into currency (code, name, numeric_code, minor_units, country_codes, source_published_on, synced_at)
        values (${currency.code}, ${currency.name}, ${currency.numericCode}, ${currency.minorUnits},
                ${currency.countryCodes}, ${published}, now())
        on conflict (code) do update set
          name = excluded.name,
          numeric_code = excluded.numeric_code,
          minor_units = excluded.minor_units,
          country_codes = excluded.country_codes,
          source_published_on = excluded.source_published_on,
          synced_at = excluded.synced_at`,
    ),
  )

  console.info(`Synced ${currencies.length} currencies from the ISO 4217 list published ${published}.`)
  if (unmatched.length > 0) console.info(`Entries without a country: ${unmatched.join("; ")}`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
