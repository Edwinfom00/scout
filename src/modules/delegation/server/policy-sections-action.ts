import "server-only"
import type { PolicyActionGrant, PolicySection, PolicyStructure } from "@/modules/delegation/@types"
import { capitalize, facts, paragraph, rules, table, type PolicyText } from "@/modules/delegation/server/policy-text"

const MODE_NAMES: Record<string, readonly [string, string]> = {
  discovery: ["Discovery", "Découverte"],
  copilot: ["Copilot", "Copilote"],
  autopilot: ["Autopilot", "Pilote automatique"],
}

const MODE_DESCRIPTIONS: Record<string, readonly [string, string]> = {
  discovery: [
    "Scout finds, compares, ranks, and explains opportunities. It does not draft external messages and performs no external action.",
    "Scout trouve, compare, classe et explique les opportunités. Il ne rédige aucun message externe et n’effectue aucune action externe.",
  ],
  copilot: [
    "Scout finds opportunities and prepares drafts and applications as proposals. Nothing is sent or submitted until you approve the exact final content, target, and recipient.",
    "Scout trouve des opportunités et prépare des brouillons et des candidatures sous forme de propositions. Rien n’est envoyé ni soumis avant que vous approuviez le contenu final exact, la cible et le destinataire.",
  ],
  autopilot: [
    "Scout finds opportunities, prepares work, and may perform only the action classes you granted below, inside their daily ceilings and fixed rules. Everything outside a granted class still needs your approval.",
    "Scout trouve des opportunités, prépare le travail et peut effectuer uniquement les catégories d’action que vous avez accordées ci-dessous, dans leurs plafonds quotidiens et leurs règles fixes. Tout ce qui sort d’une catégorie accordée nécessite toujours votre approbation.",
  ],
}

const ACTION_NAMES: Record<string, readonly [string, string]> = {
  "email.send": ["Send email", "Envoyer des e-mails"],
  "application.submit": ["Submit applications", "Soumettre des candidatures"],
  "calendar.schedule": ["Schedule calendar events", "Planifier des événements d’agenda"],
}

const CONNECTION_NAMES: Record<string, string> = { gmail: "Gmail", outlook: "Outlook" }

const RULE_TEXT: Record<string, readonly [string, string]> = {
  approved_templates_only: [
    "use only a template version you reviewed and made eligible for Autopilot",
    "utiliser uniquement une version de modèle que vous avez relue et rendue éligible au Pilote automatique",
  ],
  verified_recipients_only: ["send only to a verified recipient", "n’envoyer qu’à un destinataire vérifié"],
  daily_limit: ["stop at the daily ceiling", "s’arrêter au plafond quotidien"],
  stops_on_unknowns: [
    "pause when a fact, recipient, or instruction is unclear",
    "s’interrompre lorsqu’un fait, un destinataire ou une instruction n’est pas clair",
  ],
  revocable_anytime: [
    "stop taking new actions as soon as you revoke the permission",
    "cesser toute nouvelle action dès que vous révoquez l’autorisation",
  ],
}

const TOOL_DECISIONS: Record<string, readonly [string, string]> = {
  connected: ["Connected", "Connecté"],
  authorized: ["Connection started, not verified", "Connexion commencée, non vérifiée"],
  skipped: ["Skipped", "Ignoré"],
  deferred: ["Decided later", "Décision reportée"],
  disconnected: ["Disconnected", "Déconnecté"],
}

const ACCESS_LABELS: Record<string, readonly [string, string]> = {
  read: ["Read", "Lecture"],
  act: ["Act", "Action"],
}

const TEMPLATE_NAMES: Record<string, readonly [string, string]> = {
  recruiter_outreach: ["Recruiter outreach", "Prise de contact avec un recruteur"],
  application_cover_note: ["Application cover note", "Note d’accompagnement de candidature"],
  follow_up: ["Application follow-up", "Relance de candidature"],
  interview_thank_you: ["Interview thank-you", "Remerciement après entretien"],
}

const PURPOSE_LABELS: Record<string, readonly [string, string]> = {
  outreach: ["Outreach", "Prise de contact"],
  application: ["Application", "Candidature"],
  follow_up: ["Follow-up", "Relance"],
  thank_you: ["Thank-you", "Remerciement"],
}

function actionLabel(grant: PolicyActionGrant, text: PolicyText) {
  const connection = CONNECTION_NAMES[grant.connection] ?? capitalize(grant.connection)
  return `${text.label(ACTION_NAMES, grant.actionClass)} via ${connection}`
}

function grantState(grant: PolicyActionGrant, text: PolicyText) {
  if (grant.state === "granted") return text.tx("Granted", "Accordée")
  if (grant.state === "withheld") return text.tx("Withheld", "Refusée")
  return text.tx("Not eligible: account not connected with Act access", "Non éligible : compte non connecté avec l’accès Action")
}

export function communicationSection(structure: PolicyStructure, text: PolicyText): PolicySection {
  const { tx, list, label, joinList } = text
  const { templates } = structure.context
  const number = 7
  const autopilotTemplates = templates.filter((template) => template.allowedModes.includes("autopilot"))
  const templateName = (key: string, fallback: string) => (TEMPLATE_NAMES[key] ? label(TEMPLATE_NAMES, key) : fallback)
  return {
    key: "communication",
    number,
    title: tx(
      "Communication voice, templates, recipients, channels, timing, and follow-up limits",
      "Ton, modèles, destinataires, canaux, horaires et limites de relance",
    ),
    summary: tx(
      "The words Scout may use, who it may write to, and how often.",
      "Les mots que Scout peut employer, à qui il peut écrire et à quelle fréquence.",
    ),
    blocks: [
      paragraph(
        tx(
          "Every external message Scout prepares speaks for you. This section fixes the templates Scout may start from, the voice it must keep, who may receive a message, which channels are allowed, and how often Scout may write. These rules apply in every mode. Autopilot adds nothing to them: it only removes the step where you approve each individual message, and only for the action classes in section 10.",
          "Chaque message externe préparé par Scout parle en votre nom. Cette section fixe les modèles dont Scout peut partir, le ton qu’il doit garder, qui peut recevoir un message, quels canaux sont autorisés et à quelle fréquence Scout peut écrire. Ces règles s’appliquent dans tous les modes. Le Pilote automatique n’y ajoute rien : il supprime seulement l’étape où vous approuvez chaque message, et uniquement pour les catégories d’action de la section 10.",
        ),
      ),
      table(
        [tx("Template", "Modèle"), tx("Purpose", "Objet"), tx("Version", "Version"), tx("Language", "Langue"), tx("Eligible modes", "Modes éligibles")],
        templates.map((template) => [
          templateName(template.templateKey, template.name),
          label(PURPOSE_LABELS, template.purpose),
          String(template.version),
          template.language.toUpperCase(),
          list(template.allowedModes.map((mode) => label(MODE_NAMES, mode)), tx("None", "Aucun")),
        ]),
      ),
      rules(number, [
        tx(
          "Scout writes external messages only from the template versions listed above, or from later versions you confirm. A template eligible for no mode is never used.",
          "Scout rédige les messages externes uniquement à partir des versions de modèles listées ci-dessus, ou de versions ultérieures que vous confirmez. Un modèle éligible à aucun mode n’est jamais utilisé.",
        ),
        tx(
          "A template eligible for Copilot may be used for a draft you approve before sending. A template eligible for Autopilot may be sent without your per-message approval only under a granted send permission in section 10.",
          "Un modèle éligible au Copilote peut servir à un brouillon que vous approuvez avant l’envoi. Un modèle éligible au Pilote automatique ne peut être envoyé sans votre approbation message par message que dans le cadre d’une autorisation d’envoi accordée à la section 10.",
        ),
        autopilotTemplates.length > 0
          ? tx(
              `Templates currently eligible for Autopilot: ${joinList(autopilotTemplates.map((template) => templateName(template.templateKey, template.name)))}.`,
              `Modèles actuellement éligibles au Pilote automatique : ${joinList(autopilotTemplates.map((template) => templateName(template.templateKey, template.name)))}.`,
            )
          : tx(
              "No template is eligible for Autopilot, so no message can be sent without your approval.",
              "Aucun modèle n’est éligible au Pilote automatique : aucun message ne peut donc être envoyé sans votre approbation.",
            ),
        tx(
          "Messages are written in the first person, as you, in a professional and courteous tone, in the template's language. Scout never adds flattery, urgency, pressure, or promises that the template and your confirmed facts do not contain.",
          "Les messages sont rédigés à la première personne, en votre nom, sur un ton professionnel et courtois, dans la langue du modèle. Scout n’ajoute jamais de flatterie, d’urgence, de pression ou de promesse absentes du modèle et de vos faits confirmés.",
        ),
        tx(
          "Variables are filled only from confirmed facts and verified opportunity data. If a variable cannot be filled reliably, the message is not sent and the gap is shown to you.",
          "Les variables sont remplies uniquement à partir de faits confirmés et de données d’opportunité vérifiées. Si une variable ne peut pas être remplie de façon fiable, le message n’est pas envoyé et le manque vous est signalé.",
        ),
        tx(
          "A recipient must be verified: a named contact at the hiring organization, or a recruiter whose address is published by that organization or by a verified source. Scout never guesses an address, never writes to a private address obtained without the person's consent, and never writes to a mailing list.",
          "Un destinataire doit être vérifié : un contact nommé au sein de l’organisation qui recrute, ou un recruteur dont l’adresse est publiée par cette organisation ou par une source vérifiée. Scout ne devine jamais une adresse, n’écrit jamais à une adresse privée obtenue sans le consentement de la personne, et n’écrit jamais à une liste de diffusion.",
        ),
        tx(
          "Email is the only channel. Scout does not send social media messages, text messages, or voice calls on your behalf.",
          "L’e-mail est le seul canal. Scout n’envoie ni messages sur les réseaux sociaux, ni SMS, ni appels vocaux en votre nom.",
        ),
        tx(
          "Scout sends at most one first-contact message per organization per role, and only on working days between 08:00 and 19:00 in the recipient's time zone, or in yours when the recipient's is unknown.",
          "Scout envoie au plus un premier message par organisation et par poste, uniquement les jours ouvrés entre 8 h et 19 h dans le fuseau horaire du destinataire, ou dans le vôtre lorsque celui du destinataire est inconnu.",
        ),
        tx(
          "Scout sends at most one follow-up in a conversation, no earlier than five working days after the previous message, and never after a reply that declines, rejects, or asks it to stop.",
          "Scout envoie au plus une relance par conversation, pas avant cinq jours ouvrés après le message précédent, et jamais après une réponse qui décline, refuse ou demande d’arrêter.",
        ),
        tx(
          "Scout does not answer replies on your behalf. A reply is shown to you, with any request it contains, and the conversation waits for you.",
          "Scout ne répond pas aux réponses à votre place. Une réponse vous est présentée, avec toute demande qu’elle contient, et la conversation attend votre intervention.",
        ),
      ]),
    ],
  }
}

export function applicationsSection(structure: PolicyStructure, text: PolicyText): PolicySection {
  const { tx } = text
  const number = 8
  const { evidence } = structure.context
  return {
    key: "applications",
    number,
    title: tx(
      "Application permissions, permitted answers, blocked questions, and escalation triggers",
      "Autorisations de candidature, réponses permises, questions bloquées et cas d’escalade",
    ),
    summary: tx(
      "What Scout may prepare for an application and which questions always come back to you.",
      "Ce que Scout peut préparer pour une candidature et quelles questions vous reviennent toujours.",
    ),
    blocks: [
      paragraph(
        tx(
          "Applications create commitments and sometimes legal statements, so they carry the tightest rules in this policy. Submitting applications is not available in Scout yet. Until it is built, verified, and offered to you as a separate decision, Scout may only prepare an application for your review, and only in Copilot or Autopilot.",
          "Les candidatures créent des engagements et parfois des déclarations juridiques : elles sont donc soumises aux règles les plus strictes de cette politique. La soumission de candidatures n’est pas encore disponible dans Scout. Tant qu’elle n’est pas construite, vérifiée et proposée comme une décision distincte, Scout peut seulement préparer une candidature pour votre relecture, et uniquement en Copilote ou en Pilote automatique.",
        ),
      ),
      facts([
        [
          tx("Application submission", "Soumission de candidature"),
          tx("Not available. Scout cannot submit an application in any mode", "Non disponible. Scout ne peut soumettre de candidature dans aucun mode"),
        ],
        [
          tx("Application preparation", "Préparation de candidature"),
          structure.authority.mode === "discovery"
            ? tx("Not allowed in Discovery", "Non autorisée en mode Découverte")
            : tx("Allowed as a proposal for your review", "Autorisée sous forme de proposition à relire"),
        ],
        [tx("Resume available", "CV disponible"), evidence.resume ? tx("Approved master resume", "CV principal approuvé") : tx("None", "Aucun")],
      ]),
      paragraph(
        tx(
          "When Scout prepares an application, it may fill in only these answers: your name and the contact email on your account; facts from your confirmed profile; your approved resume; your declared work authorization for the countries you declared; and your contract-type and location preferences. Every other question is left empty and marked for you.",
          "Lorsque Scout prépare une candidature, il peut remplir uniquement ces réponses : votre nom et l’e-mail de contact de votre compte ; les faits de votre profil confirmé ; votre CV approuvé ; votre autorisation de travail déclarée pour les pays déclarés ; et vos préférences de type de contrat et de lieu. Toute autre question est laissée vide et signalée pour vous.",
        ),
      ),
      paragraph(
        tx(
          "These questions always come back to you, in every mode: salary or pay expectations; any signature, declaration, or legal attestation; criminal record; health or disability; demographic or equal-opportunity questions; references; notice period and start date; visa or sponsorship questions for a country you did not declare; essays or opinion questions; skills tests or assessments; consent to background checks; and any request to create an account or set a password.",
          "Ces questions vous reviennent toujours, quel que soit le mode : prétentions salariales ; toute signature, déclaration ou attestation juridique ; casier judiciaire ; santé ou handicap ; questions démographiques ou d’égalité des chances ; références ; préavis et date de disponibilité ; questions de visa ou de parrainage pour un pays non déclaré ; rédactions ou questions d’opinion ; tests ou évaluations de compétences ; consentement à des vérifications d’antécédents ; et toute demande de création de compte ou de mot de passe.",
        ),
      ),
      rules(number, [
        tx(
          "Scout never submits an application. Application submission is not an available action class, and approving this policy does not grant it.",
          "Scout ne soumet jamais de candidature. La soumission de candidature n’est pas une catégorie d’action disponible, et l’approbation de cette politique ne l’accorde pas.",
        ),
        tx(
          "A prepared application is a proposal. It is shown to you in full, with every answer and its source, before anything leaves Scout.",
          "Une candidature préparée est une proposition. Elle vous est présentée en entier, avec chaque réponse et sa source, avant que quoi que ce soit ne quitte Scout.",
        ),
        tx(
          "Scout fills in an answer only from the permitted sources above. If a required answer is missing, the application stays incomplete and Scout asks you.",
          "Scout ne remplit une réponse qu’à partir des sources autorisées ci-dessus. Si une réponse obligatoire manque, la candidature reste incomplète et Scout vous consulte.",
        ),
        tx(
          "The blocked questions above are never answered by Scout, not even with an answer you gave before for another application.",
          "Scout ne répond jamais aux questions bloquées ci-dessus, pas même avec une réponse que vous avez donnée auparavant pour une autre candidature.",
        ),
        tx(
          "Scout escalates to you when a form asks for something unexpected, when an answer would need a claim the evidence does not support, when a site behaves differently from how it was verified, or when a step would accept terms on your behalf.",
          "Scout vous sollicite lorsqu’un formulaire demande quelque chose d’inattendu, lorsqu’une réponse exigerait une affirmation non justifiée par les preuves, lorsqu’un site se comporte autrement que lors de sa vérification, ou lorsqu’une étape accepterait des conditions en votre nom.",
        ),
        tx(
          "Scout never creates an account, accepts terms of service, or provides a password on a job site for you.",
          "Scout ne crée jamais de compte, n’accepte jamais de conditions d’utilisation et ne fournit jamais de mot de passe sur un site d’emploi à votre place.",
        ),
      ]),
    ],
  }
}

export function connectedToolsSection(structure: PolicyStructure, text: PolicyText): PolicySection {
  const { tx, list, label } = text
  const number = 9
  const { tools } = structure.context
  return {
    key: "connected_tools",
    number,
    title: tx(
      "Connected-tool inventory, read scopes, action scopes, and revocation behavior",
      "Inventaire des outils connectés, portées de lecture et d’action, et révocation",
    ),
    summary: tx(
      "Which accounts you connected, what Scout may do with each, and how you take access back.",
      "Quels comptes vous avez connectés, ce que Scout peut faire avec chacun et comment reprendre l’accès.",
    ),
    blocks: [
      paragraph(
        tx(
          "Connecting a tool gives Scout a technical way to reach an account. It does not, by itself, give Scout permission to use that account. Using a connection requires the AI Delegation Agreement, a purpose described in this policy, and, for any action, a separate action-class decision. Read access and act access are always separate.",
          "Connecter un outil donne à Scout un moyen technique d’accéder à un compte. Cela ne lui donne pas, à soi seul, l’autorisation d’utiliser ce compte. Utiliser une connexion exige l’Accord de délégation à l’IA, une finalité décrite dans cette politique et, pour toute action, une décision distincte de catégorie d’action. L’accès en lecture et l’accès en action restent toujours séparés.",
        ),
      ),
      tools.length > 0
        ? table(
            [tx("Tool", "Outil"), tx("Status", "Statut"), tx("Access chosen", "Accès choisi")],
            tools.map((tool) => [
              tool.name,
              label(TOOL_DECISIONS, tool.decision),
              list(tool.access.map((access) => label(ACCESS_LABELS, access)), tx("None", "Aucun")),
            ]),
          )
        : paragraph(tx("You have not connected any tools.", "Vous n’avez connecté aucun outil.")),
      rules(number, [
        tx(
          "A connection is not authority. Scout uses a connected account only after the AI Delegation Agreement is accepted, only for a purpose in this policy, and only with the access level you chose for it.",
          "Une connexion n’est pas une autorisation. Scout n’utilise un compte connecté qu’après l’acceptation de l’Accord de délégation à l’IA, uniquement pour une finalité de cette politique et uniquement avec le niveau d’accès que vous avez choisi.",
        ),
        tx(
          "Read access is used only to find information related to your job search, such as replies to messages Scout prepared or interview invitations. Scout does not read unrelated messages, files, or events, and does not use them to train any model.",
          "L’accès en lecture sert uniquement à trouver des informations liées à votre recherche d’emploi, comme les réponses aux messages préparés par Scout ou les invitations à un entretien. Scout ne lit pas les messages, fichiers ou événements sans rapport, et ne les utilise pour entraîner aucun modèle.",
        ),
        tx(
          "Act access is used only through a granted action class in section 10. Act access without a granted class allows nothing.",
          "L’accès en action n’est utilisé qu’à travers une catégorie d’action accordée à la section 10. Sans catégorie accordée, l’accès en action ne permet rien.",
        ),
        tx(
          "Scout never deletes, archives, forwards, labels, or moves your content, changes account settings, or manages contacts in a connected account.",
          "Scout ne supprime, n’archive, ne transfère, n’étiquette ni ne déplace jamais votre contenu, ne modifie jamais les réglages du compte et ne gère jamais les contacts d’un compte connecté.",
        ),
        tx(
          "When you disconnect a tool in Scout, the disconnection is recorded before the provider cleanup runs. Every permission tied to that connection stops working immediately. Reconnecting the tool does not restore an earlier permission: you decide again.",
          "Lorsque vous déconnectez un outil dans Scout, la déconnexion est enregistrée avant le nettoyage chez le fournisseur. Toute autorisation liée à cette connexion cesse immédiatement de fonctionner. Reconnecter l’outil ne rétablit pas une autorisation antérieure : vous décidez à nouveau.",
        ),
        tx(
          "Scout never sees or stores your password. Access tokens are held by the connection provider, and you can also revoke them from the provider's own security settings.",
          "Scout ne voit ni ne conserve jamais votre mot de passe. Les jetons d’accès sont détenus par le fournisseur de connexion, et vous pouvez aussi les révoquer depuis les réglages de sécurité du fournisseur.",
        ),
        tx(
          "LinkedIn capabilities stay disabled until each intended operation has been verified and offered to you. Connecting LinkedIn does not enable messaging, applying, or posting.",
          "Les fonctionnalités LinkedIn restent désactivées tant que chaque opération prévue n’a pas été vérifiée et proposée. Connecter LinkedIn n’active ni la messagerie, ni la candidature, ni la publication.",
        ),
      ]),
    ],
  }
}

export function authorityMatrixSection(structure: PolicyStructure, text: PolicyText): PolicySection {
  const { tx, label, joinList } = text
  const number = 10
  const { mode, actions, unavailableActions, fixedRules } = structure.authority
  const granted = actions.filter((grant) => grant.state === "granted")
  const modeName = label(MODE_NAMES, mode)
  const yes = tx("Yes", "Oui")
  const no = tx("No", "Non")
  const never = tx("Never", "Jamais")
  const statedTask = tx("For a stated task", "Pour une tâche indiquée")
  const proposal = tx("Yes, as a proposal", "Oui, comme proposition")
  const asksYou = tx("No: asks you", "Non : vous consulte")
  return {
    key: "authority_matrix",
    number,
    title: tx("Discovery, Copilot, and Autopilot authority matrix", "Matrice d’autorité Découverte, Copilote et Pilote automatique"),
    summary: tx(
      "Your working mode, every action decision, and what each mode allows.",
      "Votre mode de travail, chaque décision d’action et ce que chaque mode permet.",
    ),
    blocks: [
      facts([
        [tx("Working mode", "Mode de travail"), modeName],
        [tx("What this mode allows", "Ce que ce mode permet"), label(MODE_DESCRIPTIONS, mode)],
        [
          tx("Granted action classes", "Catégories d’action accordées"),
          granted.length > 0 ? joinList(granted.map((grant) => actionLabel(grant, text))) : tx("None", "Aucune"),
        ],
      ]),
      table(
        [tx("Capability", "Capacité"), label(MODE_NAMES, "discovery"), label(MODE_NAMES, "copilot"), label(MODE_NAMES, "autopilot")],
        [
          [tx("Find, rank, and explain opportunities", "Trouver, classer et expliquer des opportunités"), yes, yes, yes],
          [tx("Read a connected account", "Lire un compte connecté"), no, statedTask, statedTask],
          [tx("Draft a message or prepare an application", "Rédiger un message ou préparer une candidature"), no, proposal, proposal],
          [
            tx("Send or submit externally", "Envoyer ou soumettre à l’extérieur"),
            never,
            tx("After your approval of the exact action", "Après votre approbation de l’action exacte"),
            tx("Only within a granted class", "Uniquement dans une catégorie accordée"),
          ],
          [
            tx("Change your profile, policy, mode, or consent", "Modifier votre profil, politique, mode ou consentement"),
            no,
            tx("Your command only", "Sur votre seule demande"),
            never,
          ],
          [
            tx("Answer a blocked question or make an unsupported claim", "Répondre à une question bloquée ou faire une affirmation non justifiée"),
            no,
            asksYou,
            asksYou,
          ],
        ],
      ),
      table(
        [tx("Action", "Action"), tx("Decision", "Décision"), tx("Daily ceiling", "Plafond quotidien")],
        actions.map((grant) => [
          actionLabel(grant, text),
          grantState(grant, text),
          grant.dailyLimit === null ? tx("None", "Aucun") : String(grant.dailyLimit),
        ]),
      ),
      paragraph(
        tx(
          `Not available in any mode: ${joinList(unavailableActions.map((action) => label(ACTION_NAMES, action)))}. These actions cannot be granted, and approving this policy does not grant them.`,
          `Indisponible dans tous les modes : ${joinList(unavailableActions.map((action) => label(ACTION_NAMES, action)))}. Ces actions ne peuvent pas être accordées, et l’approbation de cette politique ne les accorde pas.`,
        ),
      ),
      rules(number, [
        tx(
          `Scout works in ${modeName} mode. Scout can never raise its own mode. Only you can, by an explicit new choice, and a higher mode creates a new policy version that needs your approval.`,
          `Scout travaille en mode ${modeName}. Scout ne peut jamais élever son propre mode. Vous seul le pouvez, par un nouveau choix explicite, et un mode supérieur crée une nouvelle version de la politique qui nécessite votre approbation.`,
        ),
        tx(
          "Lowering the mode takes effect immediately and withdraws every Autopilot permission before the lower mode is recorded.",
          "L’abaissement du mode prend effet immédiatement et retire toute autorisation de Pilote automatique avant l’enregistrement du mode inférieur.",
        ),
        granted.length > 0
          ? tx(
              `Each granted action class applies only to the exact connected account it was granted for, and only up to its daily ceiling. Granted: ${joinList(granted.map((grant) => `${actionLabel(grant, text)} up to ${grant.dailyLimit} per day`))}.`,
              `Chaque catégorie d’action accordée s’applique uniquement au compte connecté exact pour lequel elle a été accordée, et seulement jusqu’à son plafond quotidien. Accordées : ${joinList(granted.map((grant) => `${actionLabel(grant, text)} jusqu’à ${grant.dailyLimit} par jour`))}.`,
            )
          : tx(
              "No action class is granted, so Scout performs no external action without your approval of that exact action.",
              "Aucune catégorie d’action n’est accordée : Scout n’effectue donc aucune action externe sans votre approbation de cette action exacte.",
            ),
        tx(
          `Every granted action class carries these fixed rules: Scout must ${joinList(fixedRules.map((rule) => label(RULE_TEXT, rule)))}.`,
          `Chaque catégorie d’action accordée comporte ces règles fixes : Scout doit ${joinList(fixedRules.map((rule) => label(RULE_TEXT, rule)))}.`,
        ),
        tx(
          "A withheld, ineligible, or unavailable action class is never performed, in any mode, whatever the instruction.",
          "Une catégorie d’action refusée, non éligible ou indisponible n’est jamais exécutée, dans aucun mode, quelle que soit l’instruction.",
        ),
        tx(
          "Every external action, even inside a granted class, passes a fresh check immediately before it happens: the current approved policy version, your consents, the connection's health, the recipient, the template version, the budget, and duplicate protection. If any check fails, the action does not happen.",
          "Chaque action externe, même dans une catégorie accordée, fait l’objet d’une nouvelle vérification juste avant d’avoir lieu : version approuvée actuelle de la politique, vos consentements, état de la connexion, destinataire, version du modèle, budget et protection contre les doublons. Si une vérification échoue, l’action n’a pas lieu.",
        ),
        tx(
          "There is no standing permission. Your approval of one action never authorizes another, and an approval expires if the content, recipient, or target changes.",
          "Il n’existe pas d’autorisation permanente. Votre approbation d’une action n’en autorise jamais une autre, et une approbation expire si le contenu, le destinataire ou la cible change.",
        ),
      ]),
    ],
  }
}
