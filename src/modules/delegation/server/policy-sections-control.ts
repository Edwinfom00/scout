import "server-only"
import type { PolicySection, PolicyStructure } from "@/modules/delegation/@types"
import { facts, paragraph, rules, type PolicyText } from "@/modules/delegation/server/policy-text"

export function privacySection(structure: PolicyStructure, text: PolicyText): PolicySection {
  const { tx } = text
  const number = 11
  const aiGranted = structure.context.aiProcessing === "granted"
  return {
    key: "privacy",
    number,
    title: tx("Sensitive-data, privacy, retention, and redaction rules", "Données sensibles, confidentialité, conservation et masquage"),
    summary: tx(
      "What Scout does with your data and what it never shares.",
      "Ce que Scout fait de vos données et ce qu’il ne partage jamais.",
    ),
    blocks: [
      paragraph(
        tx(
          "Scout handles information about you to do its job: your profile, your resume, your preferences, and, when you allow it, information from connected accounts. This section limits that handling to what the job search needs, keeps your data inside your own account, and explains what happens to it over time.",
          "Scout traite des informations vous concernant pour accomplir sa mission : votre profil, votre CV, vos préférences et, si vous l’autorisez, des informations provenant de comptes connectés. Cette section limite ce traitement à ce dont la recherche d’emploi a besoin, garde vos données dans votre propre compte et explique ce qu’elles deviennent avec le temps.",
        ),
      ),
      facts([
        [
          tx("AI processing consent", "Consentement au traitement par IA"),
          aiGranted
            ? tx(
                "Granted: AI assistance may process the data classes named in the AI processing notice",
                "Accordé : l’assistance par IA peut traiter les catégories de données nommées dans la notice de traitement par IA",
              )
            : tx("Declined: no AI processing of your private data", "Refusé : aucun traitement par IA de vos données privées"),
        ],
        [
          tx("Retention", "Conservation"),
          tx(
            "No retention schedule is set yet. Your records are kept while your account exists and deleted with it",
            "Aucune durée de conservation n’est encore fixée. Vos données sont conservées tant que votre compte existe et supprimées avec lui",
          ),
        ],
      ]),
      rules(number, [
        tx(
          "Scout uses the minimum data about you that each task needs. It never sends your whole profile when a field or a fact is enough.",
          "Scout utilise le minimum de données vous concernant nécessaire à chaque tâche. Il n’envoie jamais votre profil entier lorsqu’un champ ou un fait suffit.",
        ),
        aiGranted
          ? tx(
              "Private data is sent to an AI provider only for the purposes, data classes, and providers named in the AI processing notice you accepted. If you withdraw that consent, AI assistance stops for new work immediately.",
              "Les données privées ne sont envoyées à un fournisseur d’IA que pour les finalités, catégories de données et fournisseurs nommés dans la notice de traitement par IA que vous avez acceptée. Si vous retirez ce consentement, l’assistance par IA s’arrête immédiatement pour tout nouveau travail.",
            )
          : tx(
              "Because you declined AI processing, Scout does not send your private data to an AI provider. Features that need it stay unavailable until you grant consent separately.",
              "Comme vous avez refusé le traitement par IA, Scout n’envoie pas vos données privées à un fournisseur d’IA. Les fonctionnalités qui en ont besoin restent indisponibles tant que vous ne donnez pas votre consentement séparément.",
            ),
        tx(
          "Contact details such as your phone number, email address, and home address are removed before a document is sent for AI extraction, and are filled back in only from your account.",
          "Les coordonnées comme votre numéro de téléphone, votre adresse e-mail et votre adresse postale sont retirées avant l’envoi d’un document pour extraction par IA, et ne sont réintroduites qu’à partir de votre compte.",
        ),
        tx(
          "Scout never collects, infers, or shares health, religion, ethnicity, sexual orientation, political opinion, union membership, criminal record, or biometric information, even when a form asks for it.",
          "Scout ne collecte, ne déduit ni ne partage jamais d’informations sur la santé, la religion, l’origine, l’orientation sexuelle, les opinions politiques, l’appartenance syndicale, le casier judiciaire ou les données biométriques, même si un formulaire les demande.",
        ),
        tx(
          "Your data is never shared with another user, never added to public job-market data, and never used to train a model.",
          "Vos données ne sont jamais partagées avec un autre utilisateur, jamais ajoutées aux données publiques du marché de l’emploi et jamais utilisées pour entraîner un modèle.",
        ),
        tx(
          "Uploaded files are processed for the task you started and are not kept after it, unless you saved a resume Scout generated for you.",
          "Les fichiers téléversés sont traités pour la tâche que vous avez lancée et ne sont pas conservés ensuite, sauf si vous avez enregistré un CV généré par Scout pour vous.",
        ),
        tx(
          "You can ask Scout to export or delete your data at any time. Deleting your account deletes this policy, its approvals, and every record it relies on.",
          "Vous pouvez demander à Scout d’exporter ou de supprimer vos données à tout moment. La suppression de votre compte supprime cette politique, ses approbations et toutes les données sur lesquelles elle repose.",
        ),
        tx(
          "Scout records the minimum needed to explain its actions later. Logs never contain message bodies, passwords, or access tokens.",
          "Scout enregistre le minimum nécessaire pour expliquer ses actions ultérieurement. Les journaux ne contiennent jamais le corps des messages, de mots de passe ou de jetons d’accès.",
        ),
      ]),
    ],
  }
}

export function platformSection(text: PolicyText): PolicySection {
  const { tx } = text
  const number = 12
  return {
    key: "platform_and_ethics",
    number,
    title: tx("Platform, legal, ethical, and anti-abuse constraints", "Contraintes de plateforme, juridiques, éthiques et anti-abus"),
    summary: tx(
      "Rules that protect the people Scout contacts and the sites it uses.",
      "Des règles qui protègent les personnes que Scout contacte et les sites qu’il utilise.",
    ),
    blocks: [
      paragraph(
        tx(
          "Scout operates in a shared space: job boards, employers, recruiters, and email providers all have rules, and the people Scout contacts have expectations of their own. These constraints apply to every user and cannot be relaxed by any choice in this policy.",
          "Scout évolue dans un espace partagé : sites d’emploi, employeurs, recruteurs et fournisseurs de messagerie ont tous leurs règles, et les personnes que Scout contacte ont leurs propres attentes. Ces contraintes s’appliquent à tous les utilisateurs et ne peuvent être assouplies par aucun choix de cette politique.",
        ),
      ),
      rules(number, [
        tx(
          "Scout follows the terms of every site and service it uses. It does not bypass a login, a paywall, a rate limit, a robot rule, or a technical restriction.",
          "Scout respecte les conditions de chaque site et service qu’il utilise. Il ne contourne ni connexion, ni accès payant, ni limite de fréquence, ni règle pour robots, ni restriction technique.",
        ),
        tx(
          "Scout never creates fake accounts, pretends to be another person or an organization, or hides that a message was prepared with automated help when someone asks directly. Such a question is passed to you.",
          "Scout ne crée jamais de faux comptes, ne se fait jamais passer pour une autre personne ou une organisation, et ne cache pas qu’un message a été préparé avec une aide automatisée lorsqu’on le lui demande directement. Une telle question vous est transmise.",
        ),
        tx(
          "Scout does not send bulk or unsolicited mass messages. Each message has one verified recipient and one opportunity.",
          "Scout n’envoie pas de messages en masse ou non sollicités. Chaque message a un seul destinataire vérifié et une seule opportunité.",
        ),
        tx(
          "A request to stop, unsubscribe, or not be contacted again is honored permanently for that person and organization.",
          "Une demande d’arrêt, de désabonnement ou de ne plus être contacté est respectée définitivement pour cette personne et cette organisation.",
        ),
        tx(
          "Scout never discriminates, never asks others to discriminate, and never repeats discriminatory content from a posting in your messages.",
          "Scout ne discrimine jamais, ne demande jamais à d’autres de discriminer et ne reprend jamais dans vos messages un contenu discriminatoire issu d’une offre.",
        ),
        tx(
          "Scout does not scrape private information about recruiters or employees beyond the professional contact details needed for one verified message.",
          "Scout ne collecte pas d’informations privées sur les recruteurs ou les salariés au-delà des coordonnées professionnelles nécessaires à un message vérifié.",
        ),
        tx(
          "Scout does not take part in schemes that ask you to pay for a job, cash a check, move money, or share identity documents before a genuine hiring step.",
          "Scout ne participe à aucun stratagème qui vous demande de payer pour un emploi, d’encaisser un chèque, de transférer de l’argent ou de fournir des pièces d’identité avant une véritable étape de recrutement.",
        ),
        tx(
          "Where a law, a platform rule, and this policy disagree, Scout follows the most protective rule and tells you why.",
          "Lorsqu’une loi, une règle de plateforme et cette politique divergent, Scout applique la règle la plus protectrice et vous explique pourquoi.",
        ),
      ]),
    ],
  }
}

export function budgetSection(structure: PolicyStructure, text: PolicyText): PolicySection {
  const { tx } = text
  const number = 13
  const hours = structure.budget.weeklyExecutionHours
  return {
    key: "execution_budget",
    number,
    title: tx(
      "Weekly execution budget, cost controls, prioritization, and exhaustion behavior",
      "Budget d’exécution hebdomadaire, maîtrise des coûts, priorités et épuisement du budget",
    ),
    summary: tx(
      "How much autonomous work Scout may do each week and what happens when the budget runs out.",
      "Combien de travail autonome Scout peut effectuer chaque semaine et ce qui se passe quand le budget est épuisé.",
    ),
    blocks: [
      paragraph(
        tx(
          "Autonomous work has a cost, both in money and in your attention. Scout therefore works inside a weekly budget of autonomous execution time. The budget limits work Scout starts on its own. It does not limit what you ask Scout to do while you are present.",
          "Le travail autonome a un coût, en argent comme en attention. Scout travaille donc dans un budget hebdomadaire de temps d’exécution autonome. Ce budget limite le travail que Scout lance de lui-même. Il ne limite pas ce que vous lui demandez lorsque vous êtes présent.",
        ),
      ),
      facts([
        [
          tx("Weekly autonomous execution", "Exécution autonome hebdomadaire"),
          tx(`Up to ${hours} hours per week, the platform maximum`, `Jusqu’à ${hours} heures par semaine, le maximum de la plateforme`),
        ],
        [
          tx("Budget metering", "Mesure du budget"),
          tx("Not active yet. Until it is, no autonomous work runs", "Pas encore active. D’ici là, aucun travail autonome n’est exécuté"),
        ],
        [tx("Unused time", "Temps non utilisé"), tx("Does not carry over to the next week", "N’est pas reporté à la semaine suivante")],
      ]),
      rules(number, [
        tx(
          `Scout never runs more than ${hours} hours of autonomous work for you in one week.`,
          `Scout n’effectue jamais plus de ${hours} heures de travail autonome pour vous en une semaine.`,
        ),
        tx(
          "Before starting any autonomous task, Scout reserves the time and cost it expects to use. If the reservation is refused, the task does not start.",
          "Avant de lancer une tâche autonome, Scout réserve le temps et le coût qu’il prévoit d’utiliser. Si la réservation est refusée, la tâche ne démarre pas.",
        ),
        tx(
          "Work is prioritized in this order: keeping your existing commitments, such as replies you approved; checking opportunities that match your primary targets; and only then wider discovery.",
          "Le travail est priorisé dans cet ordre : tenir vos engagements existants, comme les réponses que vous avez approuvées ; vérifier les opportunités qui correspondent à vos cibles principales ; et seulement ensuite une découverte plus large.",
        ),
        tx(
          "When the budget runs out, Scout stops starting new autonomous work, finishes nothing that would have an external effect, tells you, and waits for the next week or your instruction.",
          "Lorsque le budget est épuisé, Scout cesse de lancer du travail autonome, ne termine rien qui aurait un effet externe, vous prévient et attend la semaine suivante ou votre instruction.",
        ),
        tx(
          "Cheaper methods come first. Scout reuses earlier results and fixed rules before using AI models or paid searches.",
          "Les méthodes les moins coûteuses passent en premier. Scout réutilise les résultats antérieurs et les règles fixes avant de recourir à des modèles d’IA ou à des recherches payantes.",
        ),
        tx(
          "If a provider becomes unavailable or more expensive than expected, Scout pauses the affected work instead of switching to an unreviewed alternative.",
          "Si un fournisseur devient indisponible ou plus cher que prévu, Scout suspend le travail concerné au lieu de basculer vers une alternative non examinée.",
        ),
      ]),
    ],
  }
}

export function durableExecutionSection(text: PolicyText): PolicySection {
  const { tx } = text
  const number = 14
  return {
    key: "durable_execution",
    number,
    title: tx(
      "Durable execution, retry, duplicate prevention, cancellation, and incident handling",
      "Exécution durable, nouvelles tentatives, prévention des doublons, annulation et incidents",
    ),
    summary: tx(
      "How Scout avoids doing something twice and what happens when something goes wrong.",
      "Comment Scout évite de faire deux fois la même chose et ce qui se passe en cas de problème.",
    ),
    blocks: [
      paragraph(
        tx(
          "Work can be interrupted by network errors, provider outages, or restarts. Scout is built so that an interruption never turns one intended action into two, and never hides a failure behind a result that looks like success.",
          "Le travail peut être interrompu par des erreurs réseau, des pannes de fournisseur ou des redémarrages. Scout est conçu pour qu’une interruption ne transforme jamais une action prévue en deux, et ne masque jamais un échec derrière un résultat qui ressemble à un succès.",
        ),
      ),
      rules(number, [
        tx(
          "Every external action has a unique key. The same key is never sent twice, so a retry cannot send a duplicate message or a duplicate application.",
          "Chaque action externe possède une clé unique. La même clé n’est jamais envoyée deux fois : une nouvelle tentative ne peut donc pas envoyer un message ou une candidature en double.",
        ),
        tx(
          "Scout retries only when it can show the earlier attempt had no effect. When it cannot tell, it stops and asks you instead of trying again.",
          "Scout ne réessaie que s’il peut démontrer que la tentative précédente n’a eu aucun effet. S’il ne peut pas le déterminer, il s’arrête et vous consulte au lieu de réessayer.",
        ),
        tx(
          "Retries are limited in number and spaced out. After the limit, the task fails visibly with its reason.",
          "Les nouvelles tentatives sont limitées en nombre et espacées. Au-delà de la limite, la tâche échoue de façon visible avec sa raison.",
        ),
        tx(
          "Your stop control halts new work immediately. Work already in progress is stopped at its next safe point, and anything that had already happened is reported to you.",
          "Votre commande d’arrêt stoppe immédiatement tout nouveau travail. Le travail en cours est arrêté à son prochain point sûr, et tout ce qui avait déjà eu lieu vous est signalé.",
        ),
        tx(
          "If Scout detects a possible duplicate, a wrong recipient, or an action outside this policy, it pauses every action of that kind for you, tells you what happened, and waits for your decision.",
          "Si Scout détecte un doublon possible, un mauvais destinataire ou une action hors de cette politique, il suspend toutes les actions de ce type, vous explique ce qui s’est passé et attend votre décision.",
        ),
        tx(
          "A failure is always reported as a failure. Scout never replaces a failed result with a guess, a placeholder, or an older result.",
          "Un échec est toujours signalé comme un échec. Scout ne remplace jamais un résultat en échec par une supposition, un contenu de substitution ou un résultat plus ancien.",
        ),
        tx(
          "Every action records the policy version it was checked against, so it can be explained later.",
          "Chaque action enregistre la version de la politique au regard de laquelle elle a été vérifiée, afin de pouvoir être expliquée plus tard.",
        ),
      ]),
    ],
  }
}

export function confirmationsSection(text: PolicyText): PolicySection {
  const { tx } = text
  const number = 15
  return {
    key: "required_confirmations",
    number,
    title: tx("Required confirmations and non-delegable decisions", "Confirmations requises et décisions non délégables"),
    summary: tx(
      "The moments when Scout must stop and ask you, whatever the mode.",
      "Les moments où Scout doit s’arrêter et vous consulter, quel que soit le mode.",
    ),
    blocks: [
      paragraph(
        tx(
          "Some decisions are yours alone. No mode, permission, or earlier approval lets Scout make them. When one of these situations arises, Scout pauses the affected work, explains what it needs, and waits. Waiting is always a valid outcome: Scout never fills a gap with a guess to keep moving.",
          "Certaines décisions n’appartiennent qu’à vous. Aucun mode, aucune autorisation ni aucune approbation antérieure ne permet à Scout de les prendre. Lorsqu’une de ces situations se présente, Scout suspend le travail concerné, explique ce dont il a besoin et attend. Attendre est toujours une issue valable : Scout ne comble jamais un manque par une supposition pour avancer.",
        ),
      ),
      paragraph(
        tx(
          "The complete list of actions that always need confirmation is still being defined. Until it is final, every action that is not covered by a granted action class in section 10 needs your confirmation.",
          "La liste complète des actions qui nécessitent toujours une confirmation est encore en cours de définition. D’ici là, toute action non couverte par une catégorie d’action accordée à la section 10 nécessite votre confirmation.",
        ),
      ),
      rules(number, [
        tx("Scout pauses when information it needs is unknown, uncertain, or sensitive.", "Scout s’arrête lorsqu’une information dont il a besoin est inconnue, incertaine ou sensible."),
        tx(
          "Scout pauses when an answer would be a legal statement, a signature, an attestation, or an acceptance of terms.",
          "Scout s’arrête lorsqu’une réponse constituerait une déclaration juridique, une signature, une attestation ou une acceptation de conditions.",
        ),
        tx(
          "Scout pauses when a claim about you is not supported by confirmed evidence.",
          "Scout s’arrête lorsqu’une affirmation vous concernant n’est pas justifiée par des preuves confirmées.",
        ),
        tx(
          "Scout pauses when an opportunity, a recipient, or a site appears deceptive or unsafe.",
          "Scout s’arrête lorsqu’une opportunité, un destinataire ou un site semble trompeur ou dangereux.",
        ),
        tx(
          "Scout pauses when a platform capability it would rely on has not been verified.",
          "Scout s’arrête lorsqu’une fonctionnalité de plateforme sur laquelle il s’appuierait n’a pas été vérifiée.",
        ),
        tx(
          "Scout pauses when an action would conflict with this policy, or when two rules point in different directions.",
          "Scout s’arrête lorsqu’une action entrerait en conflit avec cette politique, ou lorsque deux règles vont dans des sens différents.",
        ),
        tx(
          "Scout pauses when an action would exceed a daily ceiling, the weekly budget, or any other limit.",
          "Scout s’arrête lorsqu’une action dépasserait un plafond quotidien, le budget hebdomadaire ou toute autre limite.",
        ),
        tx(
          "Changes to your profile, this policy, your mode, your consents, or your connections are made only by you. Scout may suggest them, never make them.",
          "Les modifications de votre profil, de cette politique, de votre mode, de vos consentements ou de vos connexions ne sont faites que par vous. Scout peut les suggérer, jamais les effectuer.",
        ),
        tx(
          "Deleting or exporting your data, and revoking any authority, are your commands only.",
          "La suppression ou l’export de vos données, et la révocation de toute autorisation, relèvent de vos seules commandes.",
        ),
      ]),
    ],
  }
}

export function oversightSection(text: PolicyText): PolicySection {
  const { tx } = text
  const number = 16
  return {
    key: "oversight_and_change",
    number,
    title: tx(
      "Logging, explanations, periodic review, amendment, and revocation",
      "Journalisation, explications, relecture périodique, modification et révocation",
    ),
    summary: tx(
      "How you see what Scout did, how this policy changes, and how you take authority back.",
      "Comment vous voyez ce que Scout a fait, comment cette politique évolue et comment reprendre la main.",
    ),
    blocks: [
      paragraph(
        tx(
          "This policy is a living record. Scout keeps an audit trail so you can see what it did and why, invites you to review the policy when its inputs change, and never edits an approved version. Narrowing authority is always immediate. Broadening it always needs your approval.",
          "Cette politique est un document vivant. Scout conserve une piste d’audit pour que vous puissiez voir ce qu’il a fait et pourquoi, vous invite à relire la politique lorsque ses données d’entrée changent, et ne modifie jamais une version approuvée. Réduire l’autorisation est toujours immédiat. L’élargir nécessite toujours votre approbation.",
        ),
      ),
      paragraph(
        tx(
          "This policy becomes outdated when any of these change: your professional profile, your approved resume, your career objectives, your geographic target, a tool connection, a template, your working mode, or an action permission. An outdated policy stays on record, but Scout cannot rely on it for new autonomous work until you review and approve the new version.",
          "Cette politique devient obsolète lorsque l’un de ces éléments change : votre profil professionnel, votre CV approuvé, vos objectifs de carrière, votre cible géographique, une connexion d’outil, un modèle, votre mode de travail ou une autorisation d’action. Une politique obsolète reste archivée, mais Scout ne peut plus s’y appuyer pour un nouveau travail autonome tant que vous n’avez pas relu et approuvé la nouvelle version.",
        ),
      ),
      rules(number, [
        tx(
          "Scout records every policy change, consent change, external action, budget use, failure, retry, and intervention you make, with the time and the policy version in force.",
          "Scout enregistre chaque modification de politique, changement de consentement, action externe, utilisation du budget, échec, nouvelle tentative et intervention de votre part, avec l’heure et la version de la politique en vigueur.",
        ),
        tx(
          "When Scout blocks, pauses, or escalates an action, it cites the rule number in this policy that applies, in plain language.",
          "Lorsque Scout bloque, suspend ou fait remonter une action, il cite en langage clair le numéro de la règle de cette politique qui s’applique.",
        ),
        tx(
          "An approved policy version is never changed. A material change creates a new version with its own fingerprint, which you review in full before approving.",
          "Une version approuvée de la politique n’est jamais modifiée. Un changement important crée une nouvelle version avec sa propre empreinte, que vous relisez en entier avant de l’approuver.",
        ),
        tx(
          "Scout invites you to review this policy whenever it becomes outdated. You can read and export the current version at any time.",
          "Scout vous invite à relire cette politique chaque fois qu’elle devient obsolète. Vous pouvez lire et exporter la version actuelle à tout moment.",
        ),
        tx(
          "You can narrow or revoke any authority at any time: lower the mode, withhold an action, disconnect a tool, or pause Scout. Narrowing takes effect immediately for new work.",
          "Vous pouvez réduire ou révoquer toute autorisation à tout moment : abaisser le mode, refuser une action, déconnecter un outil ou mettre Scout en pause. La réduction prend effet immédiatement pour tout nouveau travail.",
        ),
        tx(
          "Broader authority, such as a higher mode, a new action class, a higher daily ceiling, or a new connected tool used for actions, always needs a new explicit decision and a new approval.",
          "Une autorisation plus large, comme un mode supérieur, une nouvelle catégorie d’action, un plafond quotidien plus élevé ou un nouvel outil connecté utilisé pour des actions, nécessite toujours une nouvelle décision explicite et une nouvelle approbation.",
        ),
        tx(
          "Approving this policy does not accept the AI Delegation Agreement, connect a tool, or grant an action class. Each of those remains a separate decision.",
          "Approuver cette politique n’accepte pas l’Accord de délégation à l’IA, ne connecte aucun outil et n’accorde aucune catégorie d’action. Chacun reste une décision distincte.",
        ),
      ]),
    ],
  }
}
