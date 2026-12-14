import "server-only"
import type { PolicyDocument, PolicyStructure } from "@/modules/delegation/@types"
import {
  applicationsSection,
  authorityMatrixSection,
  communicationSection,
  connectedToolsSection,
} from "@/modules/delegation/server/policy-sections-action"
import {
  budgetSection,
  confirmationsSection,
  durableExecutionSection,
  oversightSection,
  platformSection,
  privacySection,
} from "@/modules/delegation/server/policy-sections-control"
import {
  careerSection,
  compensationSection,
  geographySection,
  identitySection,
  resumeSection,
  scoringSection,
} from "@/modules/delegation/server/policy-sections-scope"
import { blockWords, countWords, createPolicyText, paragraph, type PolicyText } from "@/modules/delegation/server/policy-text"

function preambleOf(structure: PolicyStructure, text: PolicyText) {
  const { tx } = text
  const holder = structure.context.holder.name ?? tx("the account holder", "le titulaire du compte")
  return [
    paragraph(
      tx(
        `This AI Delegation Policy is the individual rulebook that governs how Scout, your job-search agent, may work for ${holder}. It was generated from the records you confirmed during onboarding: your professional profile, your approved resume, your career objectives, your geographic target, your tool connections, your working mode, your action permissions, and your communication templates. It turns those choices into rules that Scout checks before it reads, prepares, or does anything for you.`,
        `Cette politique de délégation à l’IA est le règlement individuel qui encadre la façon dont Scout, votre agent de recherche d’emploi, peut travailler pour ${holder}. Elle a été générée à partir des données que vous avez confirmées pendant l’intégration : votre profil professionnel, votre CV approuvé, vos objectifs de carrière, votre cible géographique, vos connexions d’outils, votre mode de travail, vos autorisations d’action et vos modèles de communication. Elle transforme ces choix en règles que Scout vérifie avant de lire, de préparer ou de faire quoi que ce soit pour vous.`,
      ),
    ),
    paragraph(
      tx(
        "The policy is both a document you can read and a structured record Scout enforces. Both share one version number and one content fingerprint. When Scout blocks, pauses, or escalates an action, it cites the rule that applies by its number, for example rule 10.2.",
        "La politique est à la fois un document que vous pouvez lire et un enregistrement structuré que Scout applique. Les deux partagent un même numéro de version et une même empreinte de contenu. Lorsque Scout bloque, suspend ou fait remonter une action, il cite la règle applicable par son numéro, par exemple la règle 10.2.",
      ),
    ),
    paragraph(
      tx(
        "Approving this policy does not connect a tool, grant a technical access scope, or accept the AI Delegation Agreement. Those are separate decisions with their own records. Approving it confirms that the rules below describe what you are willing to delegate, and nothing more. When a narrower decision you make later disagrees with this policy, the narrower decision applies until you approve a new version.",
        "Approuver cette politique ne connecte aucun outil, n’accorde aucune portée d’accès technique et n’accepte pas l’Accord de délégation à l’IA. Ce sont des décisions distinctes, chacune avec son propre enregistrement. L’approuver confirme que les règles ci-dessous décrivent ce que vous acceptez de déléguer, et rien de plus. Lorsqu’une décision plus restrictive prise ensuite contredit cette politique, la décision plus restrictive s’applique jusqu’à ce que vous approuviez une nouvelle version.",
      ),
    ),
    paragraph(
      tx(
        "Some capabilities described here are not available in Scout yet. Where that is the case, the policy says so plainly, and the rule keeps the capability off until it is built, verified, and offered to you as a separate decision.",
        "Certaines fonctionnalités décrites ici ne sont pas encore disponibles dans Scout. Dans ce cas, la politique le dit clairement, et la règle maintient la fonctionnalité désactivée jusqu’à ce qu’elle soit construite, vérifiée et proposée comme une décision distincte.",
      ),
    ),
  ]
}

export function composePolicyDocument(structure: PolicyStructure): PolicyDocument {
  const text = createPolicyText(structure.language)
  const { context } = structure
  return {
    title: text.tx("AI Delegation Policy", "Politique de délégation à l’IA"),
    preamble: preambleOf(structure, text),
    sections: [
      identitySection(context, text),
      careerSection(context, text),
      geographySection(context, text),
      compensationSection(context, text),
      scoringSection(text),
      resumeSection(context, text),
      communicationSection(structure, text),
      applicationsSection(structure, text),
      connectedToolsSection(structure, text),
      authorityMatrixSection(structure, text),
      privacySection(structure, text),
      platformSection(text),
      budgetSection(structure, text),
      durableExecutionSection(text),
      confirmationsSection(text),
      oversightSection(text),
    ],
  }
}

export function policyWordCount(document: PolicyDocument) {
  return countWords([
    ...document.preamble.flatMap(blockWords),
    ...document.sections.flatMap((section) => [section.title, section.summary, ...section.blocks.flatMap(blockWords)]),
  ])
}
