import type {
  ExtractedListing,
  ExtractedLocation,
  FieldEvidence,
  NormalizationResult,
  OpportunityPlace,
  OpportunityWorkplaceMode,
  PlaceResolver,
} from "@/modules/opportunity-index/@types";
import {
  FRESHNESS_POLICY,
  NORMALIZATION_VERSION,
  OPPORTUNITY_LIMITS,
} from "@/modules/opportunity-index/constants/opportunity";
import {
  contentHash,
  descriptionFingerprint,
  identityKey,
} from "@/modules/opportunity-index/server/fingerprint";
import {
  classifyEmploymentType,
  classifySeniority,
  classifySponsorship,
  classifyWorkplace,
  extractEducation,
  extractLanguages,
  extractMinimumYears,
} from "@/modules/opportunity-index/server/normalization/classification";
import {
  parseLocationLabels,
  parsePhysicalLocation,
  type LocationPart,
} from "@/modules/opportunity-index/server/normalization/location";
import {
  cleanOrganizationName,
  organizationKey,
} from "@/modules/opportunity-index/server/normalization/organization";
import { extractSalaryFromText, normalizeCompensation } from "@/modules/opportunity-index/server/normalization/salary";
import { extractSections } from "@/modules/opportunity-index/server/normalization/sections";
import { splitSkills } from "@/modules/opportunity-index/server/normalization/skills";
import {
  collapseWhitespace,
  htmlToText,
  truncate,
} from "@/modules/opportunity-index/server/normalization/text";
import {
  cleanTitle,
  normalizeTitle,
  titleKey,
} from "@/modules/opportunity-index/server/normalization/title";
import {
  canonicalizeUrl,
  websiteOrigin,
} from "@/modules/opportunity-index/server/normalization/url";

const LISTING_KEY = /^[\w:.\-]{1,300}$/;

function parseDate(value: string | null, now: Date): Date | null {
  if (!value) return null;
  const numeric = /^\d{10,13}$/.test(value)
    ? Number(value) * (value.length === 10 ? 1000 : 1)
    : Number.NaN;
  const date = Number.isNaN(numeric) ? new Date(value) : new Date(numeric);
  if (Number.isNaN(date.getTime())) return null;
  if (date.getTime() > now.getTime() + 24 * 60 * 60 * 1000) return null;
  if (date.getUTCFullYear() < 2000) return null;
  return date;
}

function isStructured(location: ExtractedLocation) {
  return (
    location.city !== null ||
    location.countryCode !== null ||
    location.countryText !== null ||
    location.region !== null
  );
}

function locationParts(
  locations: readonly ExtractedLocation[],
): LocationPart[] {
  const parts: LocationPart[] = [];
  const labelOnly: string[] = [];
  for (const location of locations) {
    if (!isStructured(location) || /\bremote\b/i.test(location.label)) {
      labelOnly.push(location.label);
      continue;
    }
    if (location.city !== null) {
      parts.push({ kind: "physical", location });
      continue;
    }
    const parsed = parsePhysicalLocation(location.label);
    parts.push({
      kind: "physical",
      location: {
        ...parsed,
        countryCode: location.countryCode,
        countryText: location.countryText ?? (location.countryCode !== null ? null : parsed.countryText),
      },
    });
  }
  return [...parts, ...parseLocationLabels(labelOnly)];
}

async function resolvePlaces(
  parts: readonly LocationPart[],
  resolver: PlaceResolver,
) {
  const places: OpportunityPlace[] = [];
  const remoteCountries = new Set<string>();
  let remote = false;
  let worldwide = false;
  for (const part of parts) {
    if (part.kind === "remote") {
      remote = true;
      if (part.worldwide) worldwide = true;
      const code =
        part.countryText === null
          ? null
          : await resolver.countryCode(part.countryText);
      if (code !== null) remoteCountries.add(code);
      continue;
    }
    if (places.length >= OPPORTUNITY_LIMITS.places) continue;
    const place = await resolver.resolve(part.location);
    places.push({
      ...place,
      label: truncate(part.location.label, OPPORTUNITY_LIMITS.placeLabel),
    });
  }
  return {
    places,
    remote,
    worldwide,
    remoteCountries: [...remoteCountries].sort(),
  };
}

function workplaceFrom(
  listing: ExtractedListing,
  located: { places: readonly OpportunityPlace[]; remote: boolean },
  descriptionText: string | null,
): {
  mode: OpportunityWorkplaceMode;
  method: "source_structured" | "source_text" | "absent";
} {
  const explicit = classifyWorkplace(listing.workplaceText);
  if (explicit !== "unspecified")
    return { mode: explicit, method: "source_structured" };
  if (located.remote && located.places.length === 0)
    return { mode: "remote", method: "source_structured" };
  const fromTitle = classifyWorkplace(listing.title);
  if (fromTitle !== "unspecified" && !located.remote)
    return { mode: fromTitle, method: "source_text" };
  if (located.remote) return { mode: "unspecified", method: "absent" };
  const fromDescription = classifyWorkplace(
    descriptionText?.slice(0, 3_000) ?? null,
  );
  if (fromDescription === "hybrid" || fromDescription === "onsite")
    return { mode: fromDescription, method: "source_text" };
  return { mode: "unspecified", method: "absent" };
}

function expiryFrom(publishedAt: Date | null) {
  if (publishedAt === null) return null;
  return new Date(
    publishedAt.getTime() +
      FRESHNESS_POLICY.maximumPostingAgeDays * 24 * 60 * 60 * 1000,
  );
}

export async function normalizeListing(
  listing: ExtractedListing,
  resolver: PlaceResolver,
  now: Date,
): Promise<NormalizationResult> {
  const listingKey = listing.listingKey.trim();
  if (!LISTING_KEY.test(listingKey))
    return {
      ok: false,
      rejection: { listingKey: null, reason: "invalid_listing_key" },
    };
  const title = truncate(
    cleanTitle(listing.title ?? ""),
    OPPORTUNITY_LIMITS.title,
  );
  if (title === "")
    return { ok: false, rejection: { listingKey, reason: "missing_title" } };
  const organization = truncate(
    cleanOrganizationName(listing.organization ?? ""),
    OPPORTUNITY_LIMITS.organization,
  );
  if (organization === "" || organizationKey(organization) === "") {
    return {
      ok: false,
      rejection: { listingKey, reason: "missing_organization" },
    };
  }
  const canonicalUrl = canonicalizeUrl(listing.sourceUrl);
  if (canonicalUrl === null)
    return { ok: false, rejection: { listingKey, reason: "invalid_url" } };
  const applicationUrl =
    canonicalizeUrl(listing.applicationUrl) ?? canonicalUrl;

  const fullText = listing.descriptionText
    ? listing.descriptionText.replace(/\r\n?/g, "\n")
    : listing.descriptionHtml
      ? htmlToText(listing.descriptionHtml)
      : null;
  const descriptionText =
    fullText === null || fullText.trim() === ""
      ? null
      : truncate(fullText.trim(), OPPORTUNITY_LIMITS.descriptionText);
  const sectionSource = listing.descriptionHtml
    ? htmlToText(listing.descriptionHtml)
    : descriptionText;
  const sections = extractSections(sectionSource);
  const skills = splitSkills(
    title,
    sections.requirements,
    sections.preferred,
    descriptionText,
  );

  const located = await resolvePlaces(
    locationParts(listing.locations),
    resolver,
  );
  const workplace = workplaceFrom(listing, located, descriptionText);

  const employmentStructured = classifyEmploymentType(listing.employmentText);
  const employmentFromTitle =
    employmentStructured ?? classifyEmploymentType(title);
  const seniority = classifySeniority(title);
  const minimumYearsExperience = extractMinimumYears(descriptionText);
  const structuredSalary = normalizeCompensation(listing.compensation);
  const salary = structuredSalary ?? extractSalaryFromText(descriptionText);
  const languages = extractLanguages(descriptionText).slice(
    0,
    OPPORTUNITY_LIMITS.languages,
  );
  const education = extractEducation(descriptionText);
  const sponsorship = classifySponsorship(descriptionText);
  const publishedAt = parseDate(listing.publishedAt, now);
  const sourceUpdatedAt = parseDate(listing.updatedAt, now);
  const remoteEligibleCountries =
    workplace.mode === "remote" && workplace.method === "source_structured"
      ? [
          ...new Set([
            ...located.remoteCountries,
            ...located.places.flatMap((place) => (place.resolution === "country_only" && place.countryCode ? [place.countryCode] : [])),
          ]),
        ].sort()
      : located.remoteCountries;
  const countryCodes = [
    ...new Set([
      ...located.places.flatMap((place) =>
        place.countryCode ? [place.countryCode] : [],
      ),
      ...remoteEligibleCountries,
    ]),
  ].sort();

  const fieldEvidence: FieldEvidence = {
    title: "source_structured",
    organization: "source_structured",
    description: descriptionText ? "source_structured" : "absent",
    employmentType: employmentStructured
      ? "source_structured"
      : employmentFromTitle
        ? "source_text"
        : "absent",
    seniority: seniority ? "source_text" : "absent",
    minimumYearsExperience:
      minimumYearsExperience === null ? "absent" : "source_text",
    workplaceMode: workplace.method,
    places: located.places.length > 0 ? "source_structured" : "absent",
    salary:
      salary === null
        ? "absent"
        : listing.compensation?.minimum != null ||
            listing.compensation?.maximum != null
          ? "source_structured"
          : "source_text",
    requiredSkills: skills.required.length > 0 ? "derived" : "absent",
    preferredSkills: skills.preferred.length > 0 ? "derived" : "absent",
    languages: languages.length > 0 ? "source_text" : "absent",
    education: education ? "source_text" : "absent",
    sponsorship: sponsorship === "unknown" ? "absent" : "source_text",
    publishedAt: publishedAt ? "source_structured" : "absent",
    expiresAt: publishedAt ? "derived" : "absent",
  };
  const known = Object.values(fieldEvidence).filter(
    (method) => method !== "absent",
  ).length;
  const confidence =
    Math.round((known / Object.keys(fieldEvidence).length) * 100) / 100;

  const normalizedTitle = normalizeTitle(title);
  const key = titleKey(title);
  const orgKey = organizationKey(organization);
  const department = listing.department
    ? truncate(
        collapseWhitespace(listing.department),
        OPPORTUNITY_LIMITS.department,
      )
    : null;

  const content = {
    canonicalUrl,
    applicationUrl,
    title,
    normalizedTitle,
    titleKey: key,
    organization,
    organizationKey: orgKey,
    organizationWebsite: websiteOrigin(listing.organizationWebsite),
    department,
    descriptionText,
    responsibilities: sections.responsibilities,
    requirements: sections.requirements,
    requiredSkills: skills.required,
    preferredSkills: skills.preferred,
    employmentType: employmentFromTitle,
    seniority,
    minimumYearsExperience,
    workplaceMode: workplace.mode,
    places: located.places,
    countryCodes,
    remoteEligibleCountries,
    salary,
    languages,
    education,
    sponsorship,
    publishedAt,
    sourceUpdatedAt,
    expiresAt: expiryFrom(publishedAt),
  };

  return {
    ok: true,
    listing: {
      ...content,
      listingKey,
      sourceUrl: canonicalUrl,
      fieldEvidence,
      confidence,
      contentHash: contentHash(content),
      descriptionFingerprint: descriptionFingerprint(descriptionText),
      identityKey: identityKey({
        organizationKey: orgKey,
        titleKey: key || normalizedTitle,
        places: located.places,
        remoteEligibleCountries,
        remote: located.remote || workplace.mode === "remote",
      }),
      normalizationVersion: NORMALIZATION_VERSION,
    },
  };
}
