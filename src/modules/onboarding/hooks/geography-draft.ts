import type {
  GeographicTargetContent,
  GeographyIssue,
  GeographyIssues,
  LocationPriority,
  PhysicalArrangement,
  PlaceKind,
  RelocationStance,
  ResolvedPlace,
  UnknownSponsorshipHandling,
  WorkArrangement,
  WorkAuthorizationStatus,
} from "@/modules/geography/@types";
import {
  GEOGRAPHY_LIMITS,
  PHYSICAL_ARRANGEMENTS,
  RELOCATION_STANCES_WITH_COUNTRIES,
  WORK_ARRANGEMENTS,
} from "@/modules/geography/constants/target";
import type { GeographicTargetInput } from "@/modules/geography/validators/geographic-target";
import { GEOGRAPHY_DRAFT_DEFAULTS } from "@/modules/onboarding/constants/geography";

export type DraftPlace = {
  placeId: string;
  kind: PlaceKind;
  name: string;
  countryCode: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type DraftInclude = {
  id: string;
  place: DraftPlace;
  radiusKm: number | null;
  priority: LocationPriority;
  arrangements: PhysicalArrangement[];
};

export type DraftExclude = {
  id: string;
  place: DraftPlace;
  radiusKm: number | null;
};

export type DraftAuthorization = {
  countryCode: string;
  status: WorkAuthorizationStatus;
};

export type GeographyDraftValues = {
  workArrangements: WorkArrangement[];
  includes: DraftInclude[];
  excludes: DraftExclude[];
  remoteCountries: string[];
  relocation: { stance: RelocationStance; countries: string[] };
  workAuthorizations: DraftAuthorization[];
  unknownSponsorship: UnknownSponsorshipHandling;
};

export type LocationRole = "include" | "exclude";

export type GeographyInputPayload = {
  [Key in keyof GeographicTargetInput]: Key extends "includes"
    ? {
        id: string;
        place: { placeId: string };
        radiusKm: number | null;
        priority: LocationPriority;
        arrangements: PhysicalArrangement[];
      }[]
    : Key extends "excludes"
      ? { id: string; place: { placeId: string }; radiusKm: number | null }[]
      : GeographicTargetInput[Key];
};

const AREA_KINDS: readonly PlaceKind[] = ["city", "point"];

export function supportsRadius(kind: PlaceKind) {
  return AREA_KINDS.includes(kind);
}

export function requiresRadius(kind: PlaceKind) {
  return kind === "point";
}

export function pointPlaceId(latitude: number, longitude: number) {
  const scale = 10 ** GEOGRAPHY_LIMITS.coordinateDecimals;
  const round = (value: number) => Math.round(value * scale) / scale;
  return `point:${round(latitude)},${round(longitude)}`;
}

export function wrapLongitude(longitude: number) {
  return ((((longitude + 180) % 360) + 360) % 360) - 180;
}

export function toDraftPlace(place: ResolvedPlace): DraftPlace {
  return {
    placeId: place.placeId,
    kind: place.kind,
    name: place.name,
    countryCode: place.countryCode,
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

export function emptyGeographyDraft(): GeographyDraftValues {
  return {
    workArrangements: [...GEOGRAPHY_DRAFT_DEFAULTS.workArrangements],
    includes: [],
    excludes: [],
    remoteCountries: [],
    relocation: {
      stance: GEOGRAPHY_DRAFT_DEFAULTS.relocationStance,
      countries: [],
    },
    workAuthorizations: [],
    unknownSponsorship: GEOGRAPHY_DRAFT_DEFAULTS.unknownSponsorship,
  };
}

export function draftFromTarget(
  target: GeographicTargetContent | null,
): GeographyDraftValues {
  if (target === null) return emptyGeographyDraft();
  return {
    workArrangements: [...target.workArrangements],
    includes: target.includes.map((location) => ({
      id: location.id,
      place: toDraftPlace(location.place),
      radiusKm: location.radiusKm,
      priority: location.priority,
      arrangements: [...location.arrangements],
    })),
    excludes: target.excludes.map((location) => ({
      id: location.id,
      place: toDraftPlace(location.place),
      radiusKm: location.radiusKm,
    })),
    remoteCountries: [...(target.remote?.eligibleCountries ?? [])],
    relocation: {
      stance: target.relocation.stance,
      countries: [...target.relocation.countries],
    },
    workAuthorizations: target.workAuthorizations.map(
      ({ countryCode, status }) => ({ countryCode, status }),
    ),
    unknownSponsorship: target.unknownSponsorship,
  };
}

export function acceptedPhysicalArrangements(
  values: Pick<GeographyDraftValues, "workArrangements">,
): PhysicalArrangement[] {
  return PHYSICAL_ARRANGEMENTS.filter((arrangement) =>
    values.workArrangements.includes(arrangement),
  );
}

export function acceptsRemote(
  values: Pick<GeographyDraftValues, "workArrangements">,
) {
  return values.workArrangements.includes("remote");
}

export function relocationAllowsCountries(stance: RelocationStance) {
  return (
    RELOCATION_STANCES_WITH_COUNTRIES as readonly RelocationStance[]
  ).includes(stance);
}

function effectiveArrangements(
  location: DraftInclude,
  accepted: readonly PhysicalArrangement[],
) {
  const kept = location.arrangements.filter((arrangement) =>
    accepted.includes(arrangement),
  );
  return kept.length > 0 ? kept : [...accepted];
}

export function toGeographyInput(
  values: GeographyDraftValues,
): GeographyInputPayload {
  const accepted = acceptedPhysicalArrangements(values);
  const workArrangements = WORK_ARRANGEMENTS.filter((arrangement) =>
    values.workArrangements.includes(arrangement),
  );
  return {
    workArrangements,
    includes:
      accepted.length === 0
        ? []
        : values.includes.map((location) => ({
            id: location.id,
            place: { placeId: location.place.placeId },
            radiusKm: supportsRadius(location.place.kind)
              ? location.radiusKm
              : null,
            priority: location.priority,
            arrangements: effectiveArrangements(location, accepted),
          })),
    excludes: values.excludes.map((location) => ({
      id: location.id,
      place: { placeId: location.place.placeId },
      radiusKm: supportsRadius(location.place.kind) ? location.radiusKm : null,
    })),
    remote: acceptsRemote(values)
      ? { eligibleCountries: [...values.remoteCountries] }
      : null,
    relocation: {
      stance: values.relocation.stance,
      countries: relocationAllowsCountries(values.relocation.stance)
        ? [...values.relocation.countries]
        : [],
    },
    workAuthorizations: values.workAuthorizations.map(
      ({ countryCode, status }) => ({ countryCode, status }),
    ),
    unknownSponsorship: values.unknownSponsorship,
  };
}

export function hasPlace(
  values: GeographyDraftValues,
  role: LocationRole,
  placeId: string,
) {
  const locations = role === "include" ? values.includes : values.excludes;
  return locations.some((location) => location.place.placeId === placeId);
}

export function addLocation(
  values: GeographyDraftValues,
  role: LocationRole,
  place: DraftPlace,
  id: string,
): GeographyDraftValues {
  if (hasPlace(values, role, place.placeId)) return values;
  const radiusKm = requiresRadius(place.kind)
    ? GEOGRAPHY_DRAFT_DEFAULTS.pointRadiusKm
    : null;
  if (role === "exclude") {
    if (values.excludes.length >= GEOGRAPHY_LIMITS.excludes) return values;
    return {
      ...values,
      includes: values.includes.filter(
        (location) => location.place.placeId !== place.placeId,
      ),
      excludes: [...values.excludes, { id, place, radiusKm }],
    };
  }
  if (values.includes.length >= GEOGRAPHY_LIMITS.includes) return values;
  const accepted = acceptedPhysicalArrangements(values);
  return {
    ...values,
    excludes: values.excludes.filter(
      (location) => location.place.placeId !== place.placeId,
    ),
    includes: [
      ...values.includes,
      {
        id,
        place,
        radiusKm,
        priority:
          values.includes.length === 0
            ? "primary"
            : GEOGRAPHY_DRAFT_DEFAULTS.priority,
        arrangements:
          accepted.length > 0 ? accepted : [...PHYSICAL_ARRANGEMENTS],
      },
    ],
  };
}

export function removeLocation(
  values: GeographyDraftValues,
  role: LocationRole,
  id: string,
): GeographyDraftValues {
  if (role === "include")
    return {
      ...values,
      includes: values.includes.filter((location) => location.id !== id),
    };
  return {
    ...values,
    excludes: values.excludes.filter((location) => location.id !== id),
  };
}

export function updateInclude(
  values: GeographyDraftValues,
  id: string,
  change: Partial<Pick<DraftInclude, "radiusKm" | "priority" | "arrangements">>,
): GeographyDraftValues {
  return {
    ...values,
    includes: values.includes.map((location) =>
      location.id === id ? { ...location, ...change } : location,
    ),
  };
}

export function updateExclude(
  values: GeographyDraftValues,
  id: string,
  change: Partial<Pick<DraftExclude, "radiusKm">>,
): GeographyDraftValues {
  return {
    ...values,
    excludes: values.excludes.map((location) =>
      location.id === id ? { ...location, ...change } : location,
    ),
  };
}

export function toggleValue<T>(values: readonly T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

export function toggleCountry(
  codes: readonly string[],
  code: string,
  limit: number,
): string[] {
  if (codes.includes(code)) return codes.filter((item) => item !== code);
  return codes.length >= limit ? [...codes] : [...codes, code];
}

export function countryRoleOf(
  values: GeographyDraftValues,
  code: string,
): LocationRole | "remote" | null {
  if (hasPlace(values, "exclude", `country:${code}`)) return "exclude";
  if (hasPlace(values, "include", `country:${code}`)) return "include";
  if (acceptsRemote(values) && values.remoteCountries.includes(code))
    return "remote";
  return null;
}

export type LocationIssues = Partial<
  Record<"place" | "radiusKm" | "priority" | "arrangements" | "id", GeographyIssue>
>;

export function locationIssuesOf(
  issues: GeographyIssues,
  role: LocationRole,
  index: number,
): LocationIssues {
  const prefix = `${role === "include" ? "includes" : "excludes"}.${index}.`;
  const found: LocationIssues = {};
  for (const [path, code] of Object.entries(issues)) {
    if (!path.startsWith(prefix)) continue;
    const field = path
      .slice(prefix.length)
      .split(".")[0] as keyof LocationIssues;
    found[field] ??= code;
  }
  return found;
}

export function sectionIssueOf(
  issues: GeographyIssues,
  section: string,
): GeographyIssue | null {
  const entry = Object.entries(issues).find(
    ([path]) => path === section || path.startsWith(`${section}.`),
  );
  return entry ? entry[1] : null;
}
