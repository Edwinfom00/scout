import type { LegalDocumentSection } from "@/modules/consent/@types"

export const BASE_PRIVACY_NOTICE_0_1_0_DRAFT_SECTIONS: readonly LegalDocumentSection[] = [
  {
    id: "scope-and-status",
    title: "What this notice covers",
    blocks: [
      { kind: "paragraph", text: "This notice explains how Scout handles personal information while you hold an account and complete onboarding. It covers your account, sign-in, security records, and the choices you record during setup. It does not cover AI processing of your professional information, connected accounts, or actions taken on your behalf. Each of those has its own notice and its own decision later in onboarding." },
      { kind: "paragraph", text: "Acknowledging this notice records that it was shown to you and that you read it. It is not consent to AI processing, acceptance of the AI Delegation Agreement, or permission for Scout to act for you, and it does not supply a legal basis that would otherwise be missing." },
    ],
  },
  {
    id: "information-we-collect",
    title: "Information Scout collects at this stage",
    blocks: [
      {
        kind: "table",
        header: ["Category", "What it contains", "Where it comes from"],
        rows: [
          ["Account", "Name, email address, email verification status, profile image address if your sign-in provider supplies one", "You, or Google or GitHub when you sign in with them"],
          ["Credentials", "A salted password hash if you set a password; provider account identifiers and tokens if you sign in with Google or GitHub", "You and your sign-in provider"],
          ["Sessions", "Session identifier, expiry, IP address, and browser user agent", "Your browser when you sign in"],
          ["Security records", "Sign-in attempts, one-time code requests, rate-limit counters, and security events such as password changes", "Scout's authentication service"],
          ["Consent records", "Which notice or agreement version you acknowledged or accepted, its content hash, the sections you acknowledged, the time, and the session reference", "Your actions in Scout"],
          ["Preferences", "Interface language and theme", "Your choices, stored in your browser"],
        ],
      },
      { kind: "paragraph", text: "Scout does not ask for your professional history, CV, career targets, or locations at this stage. Those are collected in later onboarding steps, each with its own explanation." },
    ],
  },
  {
    id: "how-we-use-information",
    title: "Why Scout uses this information",
    blocks: [
      {
        kind: "list",
        items: [
          "To create and secure your account, sign you in, and keep you signed in.",
          "To send sign-in and password-reset codes to your email address.",
          "To detect and limit abuse, such as repeated failed sign-in attempts.",
          "To keep an exact, unchangeable record of the notices and agreements you acknowledged or accepted.",
          "To resume onboarding where you left it, on any device.",
        ],
      },
      { kind: "paragraph", text: "Scout does not use this information for advertising, does not sell it, and does not send it to an AI model at this stage." },
    ],
  },
  {
    id: "service-providers",
    title: "Service providers",
    blocks: [
      {
        kind: "table",
        header: ["Provider", "Purpose", "Information involved"],
        rows: [
          ["Neon", "Database hosting", "All account, session, security, and consent records"],
          ["Resend", "Email delivery", "Your email address and the code being sent"],
          ["Google, GitHub", "Sign-in, only if you choose it", "The identity and profile details the provider returns"],
          ["Scout's application server", "Running the service", "Requests made while you use Scout"],
        ],
      },
      { kind: "paragraph", text: "Processing locations, transfer safeguards, and provider contract terms are not final in this draft. The published notice must name them before it is used." },
    ],
  },
  {
    id: "retention",
    title: "How long information is kept",
    blocks: [
      { kind: "paragraph", text: "A retention schedule has not been decided. Until it is, consent records are kept unchanged because they prove what you were shown and when, and an account with consent records cannot be removed except through a deletion process that is still to be designed. Sessions end when they expire or when you sign out." },
    ],
  },
  {
    id: "your-choices-and-rights",
    title: "Your choices and rights",
    blocks: [
      { kind: "paragraph", text: "Depending on where you live, you may have the right to access, correct, export, or delete your information, to object to or restrict some processing, and to complain to a data protection authority. You can stop onboarding at any time; nothing is activated until every required step is complete. The contact point for requests and the identity of the responsible organization are `[to be supplied]`." },
    ],
  },
  {
    id: "changes-to-this-notice",
    title: "Changes to this notice",
    blocks: [
      { kind: "paragraph", text: "Each version of this notice has a version number and a content fingerprint. When a version changes what Scout collects or why, Scout asks you to review and acknowledge it again before you continue." },
    ],
  },
]
