import type {
  TemplateKey,
  TemplateMode,
  TemplateVariable,
} from "@/modules/templates/@types";
import { TEMPLATE_VARIABLE_PATTERN } from "@/modules/templates/constants/templates";
import { isTemplateVariable } from "@/modules/templates/validators/template";

export type TemplateDraft = {
  subject: string;
  body: string;
  allowedModes: TemplateMode[];
};

export type TemplateSegment =
  | { kind: "text"; value: string }
  | { kind: "variable"; name: TemplateVariable; raw: string }
  | { kind: "unknown"; raw: string };

export type LimitTone = "ok" | "near" | "over";

export const NEAR_LIMIT_RATIO = 0.9;

export function variableToken(name: TemplateVariable) {
  return `{{${name}}}`;
}

export function templateSegments(text: string): TemplateSegment[] {
  const segments: TemplateSegment[] = [];
  let cursor = 0;
  for (const match of text.matchAll(TEMPLATE_VARIABLE_PATTERN)) {
    const start = match.index;
    if (start > cursor)
      segments.push({ kind: "text", value: text.slice(cursor, start) });
    const name = match[1];
    segments.push(
      isTemplateVariable(name)
        ? { kind: "variable", name, raw: match[0] }
        : { kind: "unknown", raw: match[0] },
    );
    cursor = start + match[0].length;
  }
  if (cursor < text.length)
    segments.push({ kind: "text", value: text.slice(cursor) });
  return segments;
}

export function insertToken(
  text: string,
  selectionStart: number | null,
  selectionEnd: number | null,
  token: string,
) {
  const start = Math.min(
    Math.max(selectionStart ?? text.length, 0),
    text.length,
  );
  const end = Math.min(Math.max(selectionEnd ?? start, start), text.length);
  return {
    text: `${text.slice(0, start)}${token}${text.slice(end)}`,
    caret: start + token.length,
  };
}

export function sameModes(
  left: readonly TemplateMode[],
  right: readonly TemplateMode[],
) {
  return (
    left.length === right.length && left.every((mode) => right.includes(mode))
  );
}

export function sameDraft(
  left: TemplateDraft,
  right: Pick<TemplateDraft, "subject" | "body"> & {
    allowedModes: readonly TemplateMode[];
  },
) {
  return (
    left.subject === right.subject &&
    left.body === right.body &&
    sameModes(left.allowedModes, right.allowedModes)
  );
}

export function limitTone(length: number, max: number): LimitTone {
  if (length > max) return "over";
  return length >= Math.floor(max * NEAR_LIMIT_RATIO) ? "near" : "ok";
}

export function nextUnreviewed(
  templates: readonly { templateKey: TemplateKey; reviewed: boolean }[],
  after: TemplateKey,
): TemplateKey | null {
  const start = templates.findIndex(
    (template) => template.templateKey === after,
  );
  for (let offset = 1; offset <= templates.length; offset += 1) {
    const candidate = templates[(start + offset) % templates.length];
    if (!candidate.reviewed && candidate.templateKey !== after)
      return candidate.templateKey;
  }
  return null;
}
