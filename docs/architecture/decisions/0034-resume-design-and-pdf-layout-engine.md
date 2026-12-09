# 0034: Resume design and PDF layout engine

Status: **Accepted**
Date: 2026-12-09

## Context

On 2026-12-09 the user asked to reproduce the resume design of the separate Resume Tailor project in Scout's resume engine ([ADR 0033](0033-validated-resume-stage-backend.md)). The design was measured from Resume Tailor's reference PDF (`src/modules/resume/fixtures/Lebenslauf_Edwin (1).pdf` in that repository) and its `design/` images. The request keeps content generation, template definition, PDF rendering, and storage independent, needs English and French, selectable text, deterministic output, and room for more templates, and allows no new dependency and no change to the onboarding frontend.

Resume Tailor exports by rasterizing the browser preview with `html2canvas` and `jsPDF`. That produces image pages without selectable text, which fails the ATS and selectable-text requirements. Only its visual design is reused.

## Decision

| Concern | Choice |
|---|---|
| Layers | `pdf-fonts.ts` (Helvetica metrics and WinAnsi encoding), `pdf-document.ts` (PDF objects), `pdf-layout.ts` (generic flow layout with no resume knowledge), `constants/templates.ts` (declarative template designs), `resume-pdf.ts` (maps `ResumeContent` and a template to layout lines). Content composition, verification, and storage are unchanged |
| Writer | Adds `Helvetica-Oblique`, URI link annotations limited to `http`, `https`, and `mailto` (`linkTarget`), catalog `/Lang` from the resume language, `/DisplayDocTitle`, and `/Author` and `/Subject` from the holder name and headline. Objects are allocated by a table instead of fixed ids |
| Layout | Styled runs (font, size, color, link) wrapped by measured width; the space between words takes the style of the preceding run, so a link never includes a leading space. Lines carry a gap and `keepWithNext`. Pagination places chains of kept lines together and moves a chain that does not fit to the next page. A chain taller than a page breaks line by line. A heading stays with the first item of its section, an entry header stays with its first bullet, a bullet never splits, and a paragraph keeps its first two and last two lines together. Output is a pure function of content and code |
| Template design | `ResumeTemplateDesign` tokens: page margins, line height, colors, type scale, spacing, heading case and rule, bullet geometry, date style and tab, contact separator, and link placement |
| Classic | Version 2 reproduces the reference: Helvetica (Arial metrics), name 20.04 pt navy `#1f3864`, headline 11.04 pt `#555555`, links in a 9 pt contact line, uppercase 12 pt headings with a 0.72 pt rule, 9.96 pt body `#1a1a1a` at 1.1566 leading, dates on a right tab 54.08 pt inside the right margin, italic organization line, and 6 / 15.96 pt bullet geometry. Section order follows the reference: profile, experience, projects, education, certifications, skills, languages |
| Modern and compact | Variants on the same tokens. Version 1 is kept because their section order is unchanged: modern has a blue accent, title-case headings, and month-name dates; compact has tighter type and spacing |
| Labels | English and French headings follow the reference (`Professional Profile`, `Work Experience`, `Profil professionnel`, …); `technologies` and `credential` labels are added |
| Versioning | `RESUME_RENDERER_VERSION` is `2`, so no version-1 render is reused. `classic` version 1 content no longer verifies, as for any retired template version in ADR 0033 |

## Consequences

- The reference's contact details (location, phone, email) are not reproduced: Scout's resume content has no holder contact facts, and the claim guard rejects contact details. The contact line shows profile links only.
- Scout has no skill groups, no interests, and no locations or months for education, so these parts of the reference cannot appear. Skills render as one comma-separated paragraph.
- Projects show the date line, role line, description bullet, and technologies bullet of the reference. The project name is the title, because Scout's project description is prose, not a tagline.
- Characters outside WinAnsi still fall back to unaccented forms or `?` (ADR 0033).
- The PDF is not tagged (no structure tree), so it is not PDF/UA. Text is extractable in reading order; ATS parsers read extracted text.
- Stored version-1 renders stay valid for approvals bound to their file hash. A new render of the same version produces a new file and hash.

## Alternatives considered

- **Rasterizing HTML as Resume Tailor does.** Rejected: image pages are neither selectable nor ATS-readable, and capture depends on the browser.
- **A PDF or layout library (`pdf-lib`, `@react-pdf/renderer`, a headless browser).** Rejected for the reasons in ADR 0033; the measured design needs only three standard fonts, rules, and links.
- **Embedding Arial or Geist.** Rejected: Helvetica has Arial's metrics, so the reference's line breaks are reproduced exactly without embedding or licensing a font.
- **A new template key.** Rejected: it would need a database enum migration. The catalog is versioned for this kind of change.

## Verification

`pdf-layout.test.ts` covers styled wrapping, link styles, hard breaks, paragraph keeps, page moves, oversized chains, first-line gaps, and link protocol filtering. `resume-pdf.test.ts` adds reading order, the classic date tab, clickable links, `/Lang`, author and subject metadata, every template in both languages as extractable text, and rejection of retired template versions. A render of the reference content was compared with the reference PDF: line breaks on page 1 are identical, positions differ by at most 0.4 pt, and the page break falls before Projects in both. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass.
