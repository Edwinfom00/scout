import { z } from "zod"
import type { GeographyIssue, GeographyIssues } from "@/modules/geography/@types"
import {
  GEOGRAPHIC_TARGET_SECTIONS,
  GEOGRAPHY_ISSUES,
  GEOGRAPHY_LIMITS,
  LOCATION_PRIORITIES,
  PHYSICAL_ARRANGEMENTS,
  RELOCATION_STANCES,
  UNKNOWN_SPONSORSHIP_HANDLING,
  WORK_ARRANGEMENTS,
  WORK_AUTHORIZATION_STATUSES,
} from "@/modules/geography/constants/target"

function issue(code: GeographyIssue) {
  return { message: code }
}

function uniqueSorted<T extends string>(values: readonly T[]) {
  return [...new Set(values)].sort()
}

const countryCode = z
  .string(issue("required"))
  .transform((value) => value.trim().toUpperCase())
  .pipe(z.string().regex(/^[A-Z]{2}$/, issue("unknown_country")))

function countryList(max: number) {
  return z.array(countryCode, issue("required")).max(max, issue("too_many")).transform(uniqueSorted)
}

function coordinate(limit: number) {
  return z
    .number(issue("invalid_coordinates"))
    .min(-limit, issue("invalid_coordinates"))
    .max(limit, issue("invalid_coordinates"))
    .optional()
}

type PlaceReference = { placeId: string } | { latitude: number; longitude: number }

const placeReferenceSchema = z
  .object(
    {
      placeId: z
        .string(issue("place_not_found"))
        .trim()
        .min(1, issue("place_not_found"))
        .max(GEOGRAPHY_LIMITS.placeId, issue("place_not_found"))
        .optional(),
      latitude: coordinate(90),
      longitude: coordinate(180),
    },
    issue("required"),
  )
  .strict()
  .transform((value, context): PlaceReference => {
    const byPoint = value.latitude !== undefined || value.longitude !== undefined
    if (value.placeId !== undefined && !byPoint) return { placeId: value.placeId }
    if (value.placeId === undefined && value.latitude !== undefined && value.longitude !== undefined) {
      return { latitude: value.latitude, longitude: value.longitude }
    }
    context.addIssue({ code: "custom", message: byPoint && value.placeId === undefined ? "invalid_coordinates" : "required" })
    return z.NEVER
  })

const radiusKm = z
  .number(issue("invalid_value"))
  .refine(Number.isFinite, issue("invalid_value"))
  .refine(
    (value) => value >= GEOGRAPHY_LIMITS.radiusKmMin && value <= GEOGRAPHY_LIMITS.radiusKmMax,
    issue("radius_out_of_range"),
  )
  .transform((value) => Math.round(value * 10) / 10)
  .nullable()

const locationId = z.uuid(issue("required"))

const includedLocationSchema = z
  .object({
    id: locationId,
    place: placeReferenceSchema,
    radiusKm,
    priority: z.enum(LOCATION_PRIORITIES, issue("invalid_value")),
    arrangements: z
      .array(z.enum(PHYSICAL_ARRANGEMENTS, issue("invalid_value")), issue("arrangements_required"))
      .min(1, issue("arrangements_required"))
      .transform(uniqueSorted),
  })
  .strict()

const excludedLocationSchema = z
  .object({
    id: locationId,
    place: placeReferenceSchema,
    radiusKm,
  })
  .strict()

export const geographicTargetInputSchema = z
  .object({
    workArrangements: z
      .array(z.enum(WORK_ARRANGEMENTS, issue("invalid_value")), issue("arrangements_required"))
      .min(1, issue("arrangements_required"))
      .transform(uniqueSorted),
    includes: z
      .array(includedLocationSchema, issue("required"))
      .max(GEOGRAPHY_LIMITS.includes, issue("too_many")),
    excludes: z
      .array(excludedLocationSchema, issue("required"))
      .max(GEOGRAPHY_LIMITS.excludes, issue("too_many")),
    remote: z
      .object({ eligibleCountries: countryList(GEOGRAPHY_LIMITS.remoteCountries) })
      .strict()
      .nullable(),
    relocation: z
      .object({
        stance: z.enum(RELOCATION_STANCES, issue("invalid_value")),
        countries: countryList(GEOGRAPHY_LIMITS.relocationCountries),
      })
      .strict(),
    workAuthorizations: z
      .array(
        z
          .object({
            countryCode,
            status: z.enum(WORK_AUTHORIZATION_STATUSES, issue("invalid_value")),
          })
          .strict(),
        issue("required"),
      )
      .max(GEOGRAPHY_LIMITS.workAuthorizations, issue("too_many")),
    unknownSponsorship: z.enum(UNKNOWN_SPONSORSHIP_HANDLING, issue("invalid_value")),
  })
  .strict()

export type GeographicTargetInput = z.output<typeof geographicTargetInputSchema>

export type PlaceReferenceInput = z.output<typeof placeReferenceSchema>

function isSection(value: unknown) {
  return typeof value === "string" && (GEOGRAPHIC_TARGET_SECTIONS as readonly string[]).includes(value)
}

function isGeographyIssue(value: string): value is GeographyIssue {
  return (GEOGRAPHY_ISSUES as readonly string[]).includes(value)
}

export function toGeographyIssues(error: z.ZodError): GeographyIssues {
  const issues: GeographyIssues = {}
  for (const { path, message } of error.issues) {
    const key = path.length === 0 ? "target" : path.map(String).join(".")
    if (path.length > 0 && !isSection(path[0])) {
      issues[key] ??= "invalid_value"
      continue
    }
    issues[key] ??= isGeographyIssue(message) ? message : "invalid_value"
  }
  return issues
}
