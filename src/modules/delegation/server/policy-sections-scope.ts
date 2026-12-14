import "server-only"
import type { PolicyContext, PolicySection } from "@/modules/delegation/@types"
import { facts, paragraph, rules, shortHash, table, type PolicyText } from "@/modules/delegation/server/policy-text"

export const SENIORITY_LABELS: Record<string, readonly [string, string]> = {
  entry: ["Entry level", "Débutant"],
  junior: ["Junior", "Junior"],
  mid: ["Mid level", "Confirmé"],
  senior: ["Senior", "Senior"],
  lead: ["Lead", "Lead"],
  principal: ["Principal", "Principal"],
  manager: ["Manager", "Manager"],
  director: ["Director", "Directeur"],
  executive: ["Executive", "Dirigeant"],
}

const EMPLOYMENT_LABELS: Record<string, readonly [string, string]> = {
  full_time: ["Full time", "Temps plein"],
  part_time: ["Part time", "Temps partiel"],
  contract: ["Contract", "Contrat"],
  freelance: ["Freelance", "Freelance"],
  temporary: ["Temporary", "Intérim"],
  internship: ["Internship", "Stage"],
  apprenticeship: ["Apprenticeship", "Alternance"],
}

export const PRIORITY_LABELS: Record<string, readonly [string, string]> = {
  primary: ["Primary", "Principale"],
  preferred: ["Preferred", "Préférée"],
  acceptable: ["Acceptable", "Acceptable"],
}

const ARRANGEMENT_LABELS: Record<string, readonly [string, string]> = {
  onsite: ["Onsite", "Sur site"],
  hybrid: ["Hybrid", "Hybride"],
  remote: ["Remote", "Télétravail"],
}

const RELOCATION_LABELS: Record<string, readonly [string, string]> = {
  willing: ["You are willing to relocate", "Vous êtes prêt à déménager"],
  discuss: ["You are open to discussing relocation", "Vous êtes ouvert à discuter d’un déménagement"],
  unwilling: ["You are not willing to relocate", "Vous ne souhaitez pas déménager"],
  unknown: ["You have not decided whether you would relocate", "Vous n’avez pas décidé si vous déménageriez"],
}

const AUTHORIZATION_LABELS: Record<string, readonly [string, string]> = {
  authorized: ["Authorized to work (declared by you)", "Autorisé à travailler (déclaré par vous)"],
  requires_sponsorship: ["Requires sponsorship (declared by you)", "Parrainage requis (déclaré par vous)"],
  unknown: ["Unknown", "Inconnu"],
}

const PERIOD_LABELS: Record<string, readonly [string, string]> = {
  year: ["per year", "par an"],
  month: ["per month", "par mois"],
  day: ["per day", "par jour"],
  hour: ["per hour", "par heure"],
}

function holderLabel(context: PolicyContext, text: PolicyText) {
  return context.holder.name ?? text.tx("the account holder", "le titulaire du compte")
}

export function identitySection(context: PolicyContext, text: PolicyText): PolicySection {
  const { tx, list } = text
  const { evidence } = context
  const number = 1
  return {
    key: "identity_and_evidence",
    number,
    title: tx("User identity and professional evidence boundary", "Identité de l’utilisateur et limites des preuves professionnelles"),
    summary: tx(
      "Who Scout works for, and the only evidence it may use about you.",
      "Pour qui Scout travaille, et les seules preuves qu’il peut utiliser à votre sujet.",
    ),
    blocks: [
      paragraph(
        tx(
          `Scout acts for one person: ${holderLabel(context, text)}. It does not act for an employer, a recruiter, a job board, or another Scout user, and it never presents itself as a human being. Everything Scout says about your experience, skills, and education must trace back to a fact you confirmed in your professional profile, or to the master resume you approved, which is itself built only from confirmed facts. This section fixes that evidence boundary so that every later rule in this policy can rely on it.`,
          `Scout agit pour une seule personne : ${holderLabel(context, text)}. Il n’agit ni pour un employeur, ni pour un recruteur, ni pour un site d’emploi, ni pour un autre utilisateur de Scout, et il ne se présente jamais comme un être humain. Tout ce que Scout dit de votre expérience, de vos compétences et de votre formation doit provenir d’un fait que vous avez confirmé dans votre profil professionnel, ou du CV principal que vous avez approuvé, lui-même construit uniquement à partir de faits confirmés. Cette section fixe cette limite des preuves afin que chaque règle suivante de cette politique puisse s’y appuyer.`,
        ),
      ),
      facts([
        [tx("Policy holder", "Titulaire de la politique"), context.holder.name ?? tx("Name not provided on the account", "Nom non renseigné sur le compte")],
        [tx("Professional profile", "Profil professionnel"), tx(`Version ${evidence.profileVersion}, confirmed by you`, `Version ${evidence.profileVersion}, confirmée par vous`)],
        [tx("Headline", "Titre"), evidence.headline ?? tx("No headline recorded", "Aucun titre enregistré")],
        [
          tx("Confirmed facts", "Faits confirmés"),
          tx(
            `${evidence.experienceCount} roles, ${evidence.educationCount} education entries, ${evidence.skills.length} skills, ${evidence.certificationCount} certifications, ${evidence.languageCount} languages`,
            `${evidence.experienceCount} postes, ${evidence.educationCount} formations, ${evidence.skills.length} compétences, ${evidence.certificationCount} certifications, ${evidence.languageCount} langues`,
          ),
        ],
        [tx("Key skills", "Compétences clés"), list(evidence.skills.slice(0, 12), tx("No skills recorded", "Aucune compétence enregistrée"))],
        [
          tx("Approved master resume", "CV principal approuvé"),
          evidence.resume
            ? tx(`Approved, content fingerprint ${shortHash(evidence.resume.contentHash)}`, `Approuvé, empreinte du contenu ${shortHash(evidence.resume.contentHash)}`)
            : tx("No resume approved", "Aucun CV approuvé"),
        ],
      ]),
      paragraph(
        tx(
          "A confirmed fact is a statement you reviewed and saved, such as a job title, an employer, dates of employment, a degree, or a skill. A proposal is anything Scout or an AI model extracted, inferred, or suggested before you confirmed it. The difference matters: only confirmed facts may leave Scout in a message, an application, or a resume. Proposals stay inside Scout, clearly labeled, until you accept or reject them.",
          "Un fait confirmé est une information que vous avez relue et enregistrée, comme un intitulé de poste, un employeur, des dates d’emploi, un diplôme ou une compétence. Une proposition est tout ce que Scout ou un modèle d’IA a extrait, déduit ou suggéré avant votre confirmation. La différence est importante : seuls les faits confirmés peuvent quitter Scout dans un message, une candidature ou un CV. Les propositions restent dans Scout, clairement signalées, jusqu’à ce que vous les acceptiez ou les refusiez.",
        ),
      ),
      rules(number, [
        tx(
          `Scout uses only the facts recorded in professional profile version ${evidence.profileVersion}, or in a later version you confirm, as evidence about you.`,
          `Scout utilise comme preuves à votre sujet uniquement les faits enregistrés dans la version ${evidence.profileVersion} de votre profil professionnel, ou dans une version ultérieure que vous confirmez.`,
        ),
        tx(
          "A fact Scout extracts, infers, or suggests is a proposal until you confirm it. A proposal never appears in a message, application, or resume as if it were confirmed.",
          "Un fait que Scout extrait, déduit ou suggère reste une proposition jusqu’à votre confirmation. Une proposition n’apparaît jamais dans un message, une candidature ou un CV comme si elle était confirmée.",
        ),
        tx(
          "Scout never states a qualification, title, employer, date, degree, certification, metric, or skill that the confirmed evidence does not support. When an answer would need such a claim, Scout pauses and asks you instead of guessing.",
          "Scout n’affirme jamais une qualification, un intitulé, un employeur, une date, un diplôme, une certification, un chiffre ou une compétence que les preuves confirmées ne justifient pas. Lorsqu’une réponse nécessiterait une telle affirmation, Scout s’arrête et vous consulte au lieu de deviner.",
        ),
        tx(
          "In external communication Scout identifies you by the name on your account. The name and appearance you chose for your agent are display settings inside Scout. They are never used as a sender name, a signature, or an identity, and they never change what Scout is allowed to do.",
          "Dans les communications externes, Scout vous identifie par le nom de votre compte. Le nom et l’apparence choisis pour votre agent sont des réglages d’affichage internes à Scout. Ils ne servent jamais de nom d’expéditeur, de signature ou d’identité, et ne modifient jamais ce que Scout est autorisé à faire.",
        ),
        tx(
          "When you correct a profile fact, earlier wording that relied on the old fact can no longer be used. Scout regenerates the affected material or asks you before reusing it, and this policy is marked for review.",
          "Lorsque vous corrigez un fait de votre profil, les formulations antérieures fondées sur l’ancien fait ne peuvent plus être utilisées. Scout régénère les éléments concernés ou vous consulte avant de les réutiliser, et cette politique est signalée pour relecture.",
        ),
        tx(
          "Scout does not merge your evidence with information about other people, and it does not reuse wording from another user's materials.",
          "Scout ne mélange pas vos preuves avec des informations concernant d’autres personnes, et ne réutilise pas les formulations des documents d’un autre utilisateur.",
        ),
        tx(
          "If you ask Scout to describe your background, it describes it only from confirmed facts and says so when a question goes beyond them.",
          "Si vous demandez à Scout de décrire votre parcours, il le décrit uniquement à partir des faits confirmés et le signale lorsqu’une question va au-delà.",
        ),
      ]),
    ],
  }
}

export function careerSection(context: PolicyContext, text: PolicyText): PolicySection {
  const { tx, list, label, quoted } = text
  const { career } = context
  const number = 2
  const none = tx("None", "Aucun")
  const noPreference = tx("No preference recorded", "Aucune préférence enregistrée")
  const exclusionCount = career.exclusions.keywords.length + career.exclusions.organizations.length + career.exclusions.industries.length
  return {
    key: "career_goals",
    number,
    title: tx("Career goals, target roles, seniority, industries, and exclusions", "Objectifs de carrière, postes visés, séniorité, secteurs et exclusions"),
    summary: tx(
      "What Scout looks for on your behalf and what it must never pursue.",
      "Ce que Scout recherche pour vous et ce qu’il ne doit jamais poursuivre.",
    ),
    blocks: [
      paragraph(
        tx(
          `Your career objectives (version ${career.version}) tell Scout which roles to pursue, at which levels, under which contract types, and which opportunities to avoid completely. Scout uses these targets to decide what is eligible before it ranks anything. A preference can make an eligible opportunity rank higher. It can never make an ineligible one eligible.`,
          `Vos objectifs de carrière (version ${career.version}) indiquent à Scout quels postes viser, à quels niveaux, sous quels types de contrat, et quelles opportunités éviter complètement. Scout s’appuie sur ces cibles pour décider de ce qui est éligible avant tout classement. Une préférence peut faire monter une opportunité éligible dans le classement. Elle ne peut jamais rendre éligible une opportunité qui ne l’est pas.`,
        ),
      ),
      table(
        [tx("Role target", "Poste visé"), tx("Also matches", "Correspond aussi à"), tx("Levels", "Niveaux"), tx("Priority", "Priorité")],
        career.roles.map((role) => [
          role.title,
          list(role.alternativeTitles, none),
          list(role.seniority.map((level) => label(SENIORITY_LABELS, level)), tx("Any level", "Tout niveau")),
          label(PRIORITY_LABELS, role.priority),
        ]),
      ),
      facts([
        [tx("Contract types", "Types de contrat"), list(career.employmentTypes.map((type) => label(EMPLOYMENT_LABELS, type)), tx("None selected", "Aucun sélectionné"))],
        [tx("Preferred industries", "Secteurs préférés"), list(career.industries, noPreference)],
        [tx("Preferred skills", "Compétences préférées"), list(career.skills, noPreference)],
        [tx("Excluded title keywords", "Mots-clés d’intitulé exclus"), list(quoted(career.exclusions.keywords), none)],
        [tx("Excluded organizations", "Organisations exclues"), list(career.exclusions.organizations, tx("None", "Aucune"))],
        [tx("Excluded industries", "Secteurs exclus"), list(career.exclusions.industries, none)],
      ]),
      rules(number, [
        tx(
          "Scout searches for and ranks opportunities against the role targets above, in priority order. Primary targets rank above preferred targets, and preferred targets rank above acceptable ones.",
          "Scout recherche et classe les opportunités selon les postes visés ci-dessus, par ordre de priorité. Les cibles principales passent avant les cibles préférées, et les cibles préférées avant les cibles acceptables.",
        ),
        tx(
          "An alternative title counts as a match only when the responsibilities in the posting are consistent with the role target it belongs to. A matching title with unrelated responsibilities is not a match.",
          "Un intitulé alternatif ne compte comme correspondance que si les responsabilités de l’offre sont cohérentes avec le poste visé auquel il se rattache. Un intitulé correspondant avec des responsabilités sans rapport n’est pas une correspondance.",
        ),
        tx(
          "A posting whose seniority is clearly outside every level you selected for that role is excluded rather than shown as a stretch. Scout tells you when a posting's level is unclear instead of assuming it.",
          "Une offre dont la séniorité est clairement hors de tous les niveaux choisis pour ce poste est exclue plutôt que présentée comme un défi. Scout vous signale lorsque le niveau d’une offre est flou au lieu de le supposer.",
        ),
        tx("A contract type you did not select disqualifies the opportunity.", "Un type de contrat que vous n’avez pas sélectionné disqualifie l’opportunité."),
        exclusionCount > 0
          ? tx(
              "An opportunity whose title contains an excluded keyword, whose employer is an excluded organization, or which belongs to an excluded industry is removed before ranking and is never contacted, prepared, or recommended.",
              "Une opportunité dont l’intitulé contient un mot-clé exclu, dont l’employeur est une organisation exclue, ou qui appartient à un secteur exclu est retirée avant le classement et ne fait jamais l’objet d’un contact, d’une préparation ou d’une recommandation.",
            )
          : tx(
              "You have not recorded exclusions. Scout applies only the platform constraints in section 12 until you add some.",
              "Vous n’avez enregistré aucune exclusion. Scout applique uniquement les contraintes de plateforme de la section 12 jusqu’à ce que vous en ajoutiez.",
            ),
        tx(
          "Preferred industries and skills raise the rank of an eligible opportunity. They never override a disqualifier in this policy.",
          "Les secteurs et compétences préférés font monter une opportunité éligible dans le classement. Ils ne priment jamais sur un critère de disqualification de cette politique.",
        ),
        tx(
          "Scout never broadens your targets on its own. It may suggest a new target and explain why, but the suggestion takes effect only after you confirm a new version of your career objectives, which makes this policy outdated until you review it again.",
          "Scout n’élargit jamais vos cibles de lui-même. Il peut suggérer une nouvelle cible en expliquant pourquoi, mais la suggestion ne prend effet qu’après votre confirmation d’une nouvelle version de vos objectifs de carrière, ce qui rend cette politique obsolète jusqu’à votre nouvelle relecture.",
        ),
      ]),
    ],
  }
}

export function geographySection(context: PolicyContext, text: PolicyText): PolicySection {
  const { tx, list, label, joinList, countryName } = text
  const { geography } = context
  const number = 3
  const remoteAllowed = geography.workArrangements.includes("remote")
  const relocationCountries = geography.relocation.countries.map(countryName)
  const wholeArea = tx("Whole area", "Toute la zone")
  const radius = (value: number | null) => (value === null ? wholeArea : `${value} km`)
  return {
    key: "geography",
    number,
    title: tx(
      "Geographic, remote, hybrid, travel, relocation, and work-authorization constraints",
      "Contraintes géographiques, télétravail, hybride, déplacements, mobilité et autorisation de travail",
    ),
    summary: tx(
      "Where you are willing to work and what Scout may say about your right to work there.",
      "Où vous acceptez de travailler et ce que Scout peut dire de votre droit d’y travailler.",
    ),
    blocks: [
      paragraph(
        tx(
          `Your geographic target (version ${geography.version}) defines where an opportunity must be located, which work arrangements you accept, and what you declared about relocation and work authorization. Location rules are checked before ranking. An opportunity that fails them is not shown as a match and no action is taken on it.`,
          `Votre cible géographique (version ${geography.version}) définit où une opportunité doit se situer, quels modes de travail vous acceptez, et ce que vous avez déclaré sur la mobilité et l’autorisation de travail. Les règles de localisation sont vérifiées avant le classement. Une opportunité qui ne les respecte pas n’est pas présentée comme correspondance et aucune action n’est menée à son sujet.`,
        ),
      ),
      facts([
        [tx("Work arrangements", "Modes de travail"), list(geography.workArrangements.map((value) => label(ARRANGEMENT_LABELS, value)), tx("None selected", "Aucun sélectionné"))],
        [tx("Remote-eligible countries", "Pays éligibles au télétravail"), list(geography.remoteCountries.map(countryName), tx("None", "Aucun"))],
        [
          tx("Relocation", "Mobilité"),
          `${label(RELOCATION_LABELS, geography.relocation.stance)}${relocationCountries.length > 0 ? ` (${joinList(relocationCountries)})` : ""}`,
        ],
        [
          tx("Unknown sponsorship", "Parrainage inconnu"),
          geography.unknownSponsorship === "exclude"
            ? tx("Opportunities with unknown sponsorship are excluded", "Les opportunités au parrainage inconnu sont exclues")
            : tx("Opportunities with unknown sponsorship are kept for your review", "Les opportunités au parrainage inconnu sont conservées pour votre relecture"),
        ],
      ]),
      geography.destinations.length > 0
        ? table(
            [tx("Destination", "Destination"), tx("Radius", "Rayon"), tx("Priority", "Priorité"), tx("Arrangements", "Modes")],
            geography.destinations.map((destination) => {
              const country = destination.countryCode ? countryName(destination.countryCode) : null
              return [
                country && country !== destination.name ? `${destination.name}, ${country}` : destination.name,
                radius(destination.radiusKm),
                label(PRIORITY_LABELS, destination.priority),
                list(destination.arrangements.map((value) => label(ARRANGEMENT_LABELS, value)), tx("None", "Aucun")),
              ]
            }),
          )
        : paragraph(tx("You have not listed any onsite or hybrid destinations.", "Vous n’avez indiqué aucune destination sur site ou hybride.")),
      geography.avoided.length > 0
        ? table(
            [tx("Avoided place", "Lieu évité"), tx("Radius", "Rayon")],
            geography.avoided.map((place) => [place.name, radius(place.radiusKm)]),
          )
        : paragraph(tx("You have not listed any places to avoid.", "Vous n’avez indiqué aucun lieu à éviter.")),
      geography.workAuthorizations.length > 0
        ? table(
            [tx("Country", "Pays"), tx("Work authorization", "Autorisation de travail")],
            geography.workAuthorizations.map((entry) => [countryName(entry.countryCode), label(AUTHORIZATION_LABELS, entry.status)]),
          )
        : paragraph(tx("You have not declared work authorization for any country.", "Vous n’avez déclaré d’autorisation de travail pour aucun pays.")),
      rules(number, [
        tx(
          "An onsite or hybrid opportunity is eligible only when its location falls inside one of your destinations, within the stated radius, and that destination allows the opportunity's arrangement.",
          "Une opportunité sur site ou hybride n’est éligible que si elle se situe dans l’une de vos destinations, dans le rayon indiqué, et si cette destination autorise son mode de travail.",
        ),
        remoteAllowed
          ? geography.remoteCountries.length > 0
            ? tx(
                `A remote opportunity is eligible only when it is open to someone working from ${joinList(geography.remoteCountries.map(countryName), "or")}.`,
                `Une opportunité en télétravail n’est éligible que si elle est ouverte à une personne travaillant depuis ${joinList(geography.remoteCountries.map(countryName), "or")}.`,
              )
            : tx(
                "Remote work is among your arrangements, but you listed no remote-eligible country, so remote opportunities are kept for your review and never acted on.",
                "Le télétravail fait partie de vos modes de travail, mais vous n’avez indiqué aucun pays éligible : les opportunités en télétravail sont donc conservées pour votre relecture et ne donnent lieu à aucune action.",
              )
          : tx(
              "You did not select remote work, so fully remote opportunities are not eligible.",
              "Vous n’avez pas choisi le télétravail : les opportunités entièrement à distance ne sont donc pas éligibles.",
            ),
        tx(
          "Avoided places override destinations. A role located inside an avoided place is excluded even when it is also inside a destination.",
          "Les lieux évités priment sur les destinations. Un poste situé dans un lieu évité est exclu même s’il se trouve aussi dans une destination.",
        ),
        geography.relocation.stance === "willing"
          ? tx(
              "Scout may present roles that require relocation to the countries you named, and must say clearly that relocation is required.",
              "Scout peut présenter des postes nécessitant un déménagement vers les pays que vous avez indiqués, et doit préciser clairement qu’un déménagement est requis.",
            )
          : geography.relocation.stance === "discuss"
            ? tx(
                "Scout may present roles that require relocation to the countries you named for your review, but never tells an employer you will relocate.",
                "Scout peut soumettre à votre relecture des postes nécessitant un déménagement vers les pays indiqués, mais ne dit jamais à un employeur que vous déménagerez.",
              )
            : tx(
                "Scout does not pursue roles that require you to relocate, and never tells an employer you will relocate.",
                "Scout ne poursuit pas les postes qui exigent un déménagement, et ne dit jamais à un employeur que vous déménagerez.",
              ),
        tx(
          "Work authorization is recorded exactly as you declared it. Scout never upgrades \"requires sponsorship\" or \"unknown\" to \"authorized\", and it never answers an authorization question for a country you did not declare.",
          "L’autorisation de travail est enregistrée exactement telle que vous l’avez déclarée. Scout ne transforme jamais « parrainage requis » ou « inconnu » en « autorisé », et ne répond jamais à une question d’autorisation pour un pays que vous n’avez pas déclaré.",
        ),
        geography.unknownSponsorship === "exclude"
          ? tx(
              "When an opportunity requires sponsorship you need, or its sponsorship stance is unknown, it is excluded.",
              "Lorsqu’une opportunité exige un parrainage dont vous avez besoin, ou que sa position sur le parrainage est inconnue, elle est exclue.",
            )
          : tx(
              "When an opportunity's sponsorship stance is unknown, it is kept for your review with the uncertainty shown, and no external action is taken on it until you decide.",
              "Lorsque la position d’une opportunité sur le parrainage est inconnue, elle est conservée pour votre relecture avec cette incertitude affichée, et aucune action externe n’est menée avant votre décision.",
            ),
        tx(
          "Scout does not accept travel requirements on your behalf. Where a posting states a travel requirement, it is shown to you, and no external action relies on an assumption about travel.",
          "Scout n’accepte pas d’exigences de déplacement en votre nom. Lorsqu’une offre mentionne des déplacements, ils vous sont signalés, et aucune action externe ne repose sur une hypothèse à ce sujet.",
        ),
        tx(
          "Scout uses place-level locations only. It never sends your home address to a search, mapping, or geocoding service.",
          "Scout utilise uniquement des localisations au niveau du lieu. Il n’envoie jamais votre adresse à un service de recherche, de cartographie ou de géocodage.",
        ),
      ]),
    ],
  }
}

export function compensationSection(context: PolicyContext, text: PolicyText): PolicySection {
  const { tx, label, formatAmount } = text
  const pay = context.career.compensation
  const number = 4
  const period = pay ? label(PERIOD_LABELS, pay.period) : ""
  const amount = (value: number) => (text.language === "fr" ? `${formatAmount(value)} ${pay?.currency} ${period}` : `${pay?.currency} ${formatAmount(value)} ${period}`)
  return {
    key: "compensation",
    number,
    title: tx("Compensation expectations and disclosure rules", "Attentes de rémunération et règles de divulgation"),
    summary: tx(
      "How pay filters opportunities, and when Scout may talk about money.",
      "Comment la rémunération filtre les opportunités, et quand Scout peut parler d’argent.",
    ),
    blocks: [
      paragraph(
        tx(
          "Compensation is private. Scout uses your expectations to filter and rank opportunities, but it treats every figure you gave as confidential. Disclosing a number to an employer can affect a negotiation you have not started yet, so disclosure always stays with you.",
          "La rémunération est confidentielle. Scout utilise vos attentes pour filtrer et classer les opportunités, mais traite chaque montant que vous avez indiqué comme confidentiel. Communiquer un chiffre à un employeur peut peser sur une négociation que vous n’avez pas encore commencée : la décision de le divulguer vous appartient toujours.",
        ),
      ),
      pay
        ? facts([
            [tx("Currency", "Devise"), pay.currency],
            [tx("Floor", "Plancher"), amount(pay.minimum)],
            [tx("Target", "Cible"), pay.target === null ? tx("No target recorded", "Aucune cible enregistrée") : amount(pay.target)],
            [
              tx("Unpublished pay", "Rémunération non publiée"),
              pay.unpublished === "exclude" ? tx("Excluded", "Exclue") : tx("Kept for your review", "Conservée pour votre relecture"),
            ],
          ])
        : facts([[tx("Compensation", "Rémunération"), tx("You chose not to set pay expectations", "Vous avez choisi de ne pas fixer d’attentes de rémunération")]]),
      rules(number, [
        pay
          ? tx(
              `An opportunity whose published pay range lies entirely below ${amount(pay.minimum)} is excluded.`,
              `Une opportunité dont la fourchette de rémunération publiée est entièrement inférieure à ${amount(pay.minimum)} est exclue.`,
            )
          : tx(
              "Scout does not filter opportunities by pay, because you did not set a floor. It still shows published pay when it is available.",
              "Scout ne filtre pas les opportunités selon la rémunération, car vous n’avez pas fixé de plancher. Il affiche tout de même la rémunération publiée lorsqu’elle est disponible.",
            ),
        tx(
          "Scout compares pay only in the currency and period you chose. It never converts currencies or annualizes figures to make an opportunity pass. A posting in a different currency or period is shown for your review.",
          "Scout compare la rémunération uniquement dans la devise et la période que vous avez choisies. Il ne convertit jamais de devise et n’annualise jamais de montant pour qu’une opportunité passe le filtre. Une offre dans une autre devise ou période vous est soumise pour relecture.",
        ),
        pay
          ? pay.unpublished === "exclude"
            ? tx("An opportunity without published pay is excluded.", "Une opportunité sans rémunération publiée est exclue.")
            : tx(
                "An opportunity without published pay is kept, marked as unpublished, and ranked below comparable opportunities whose pay is known to meet your floor.",
                "Une opportunité sans rémunération publiée est conservée, signalée comme telle, et classée après les opportunités comparables dont la rémunération atteint votre plancher.",
              )
          : null,
        tx(
          "Scout never discloses your floor, your target, your current pay, or your pay history to an employer or recruiter, in a message or in a form, unless you approve that exact disclosure for that exact opportunity.",
          "Scout ne communique jamais votre plancher, votre cible, votre rémunération actuelle ou votre historique de rémunération à un employeur ou à un recruteur, dans un message ou un formulaire, sauf si vous approuvez cette divulgation précise pour cette opportunité précise.",
        ),
        tx(
          "When an application form or a recruiter asks for a salary expectation, Scout pauses and asks you. A pay question is always a confirmation point, in every mode.",
          "Lorsqu’un formulaire de candidature ou un recruteur demande des prétentions salariales, Scout s’arrête et vous consulte. Une question de rémunération est toujours un point de confirmation, quel que soit le mode.",
        ),
        tx(
          "Your compensation figures are used only for matching and are never included in a template, a resume, or a shared report.",
          "Vos montants de rémunération servent uniquement à la correspondance et ne figurent jamais dans un modèle, un CV ou un rapport partagé.",
        ),
      ]),
    ],
  }
}

export function scoringSection(text: PolicyText): PolicySection {
  const { tx } = text
  const number = 5
  return {
    key: "opportunity_scoring",
    number,
    title: tx(
      "Opportunity scoring, disqualifiers, and source-verification requirements",
      "Évaluation des opportunités, critères de disqualification et vérification des sources",
    ),
    summary: tx(
      "How opportunities become eligible, how they are ranked, and when they are thrown out.",
      "Comment les opportunités deviennent éligibles, comment elles sont classées et quand elles sont écartées.",
    ),
    blocks: [
      paragraph(
        tx(
          "Scout evaluates every opportunity in two steps. First it checks eligibility, using fixed rules drawn from sections 2, 3, and 4. Only then does it rank the eligible opportunities, using your preferences and, where you allowed AI processing, a similarity score. The order matters: AI judgment and similarity can change the order of eligible opportunities, but they can never turn a disqualified opportunity into a recommendation.",
          "Scout évalue chaque opportunité en deux temps. Il vérifie d’abord l’éligibilité, à l’aide de règles fixes tirées des sections 2, 3 et 4. Ensuite seulement, il classe les opportunités éligibles selon vos préférences et, si vous avez autorisé le traitement par IA, un score de similarité. L’ordre compte : le jugement de l’IA et la similarité peuvent modifier l’ordre des opportunités éligibles, mais ne transforment jamais une opportunité disqualifiée en recommandation.",
        ),
      ),
      paragraph(
        tx(
          "An opportunity is disqualified when it is closed or expired; when it is outside your role targets, levels, or contract types; when it fails your location, remote, relocation, or authorization rules; when its published pay is below your floor; when it matches an exclusion; when applying would require a claim your evidence does not support; or when it appears deceptive.",
          "Une opportunité est disqualifiée lorsqu’elle est fermée ou expirée ; lorsqu’elle sort de vos postes visés, de vos niveaux ou de vos types de contrat ; lorsqu’elle ne respecte pas vos règles de localisation, de télétravail, de mobilité ou d’autorisation ; lorsque sa rémunération publiée est inférieure à votre plancher ; lorsqu’elle correspond à une exclusion ; lorsque postuler exigerait une affirmation que vos preuves ne justifient pas ; ou lorsqu’elle semble trompeuse.",
        ),
      ),
      rules(number, [
        tx(
          "Eligibility comes first and is deterministic. Role, level, contract type, geography, work authorization, pay, and exclusions are checked against this policy before any ranking.",
          "L’éligibilité passe en premier et elle est déterministe. Le poste, le niveau, le type de contrat, la géographie, l’autorisation de travail, la rémunération et les exclusions sont vérifiés au regard de cette politique avant tout classement.",
        ),
        tx(
          "Similarity and AI judgment may reorder eligible opportunities. They can never make an ineligible opportunity eligible, and they are never the only reason an opportunity is excluded.",
          "La similarité et le jugement de l’IA peuvent réordonner les opportunités éligibles. Ils ne rendent jamais éligible une opportunité qui ne l’est pas, et ne sont jamais la seule raison d’une exclusion.",
        ),
        tx(
          "Every opportunity Scout presents links to the source it came from and shows when it was retrieved. Scout checks again that a posting is still open immediately before any external action based on it.",
          "Chaque opportunité présentée par Scout renvoie à sa source et indique quand elle a été récupérée. Scout vérifie à nouveau qu’une offre est toujours ouverte juste avant toute action externe fondée sur elle.",
        ),
        tx(
          "Scout treats a posting as possibly deceptive when it asks for payment, asks for identity documents or bank details before an interview, uses an address or domain that does not match the stated employer, or contradicts itself about who the employer is. A possibly deceptive posting is removed from every action and shown to you with the reason.",
          "Scout considère une offre comme potentiellement trompeuse lorsqu’elle demande un paiement, réclame des pièces d’identité ou des coordonnées bancaires avant un entretien, utilise une adresse ou un domaine qui ne correspond pas à l’employeur annoncé, ou se contredit sur l’identité de l’employeur. Une offre potentiellement trompeuse est écartée de toute action et vous est signalée avec la raison.",
        ),
        tx(
          "Each ranked opportunity carries a plain-language explanation: why it matched, which of your preferences raised it, and which uncertainty remains.",
          "Chaque opportunité classée est accompagnée d’une explication en langage clair : pourquoi elle correspond, quelles préférences l’ont fait monter, et quelle incertitude subsiste.",
        ),
        tx(
          "Scout never uses age, gender, ethnicity, religion, disability, health, family status, or any other protected characteristic, whether stated or inferred, to rank or filter opportunities.",
          "Scout n’utilise jamais l’âge, le genre, l’origine, la religion, le handicap, la santé, la situation familiale ou toute autre caractéristique protégée, déclarée ou déduite, pour classer ou filtrer les opportunités.",
        ),
        tx(
          "Scout retrieves opportunities only from sources whose use has been reviewed and enabled. An unreviewed source is not used in any mode, even when it would produce more results.",
          "Scout récupère les opportunités uniquement auprès de sources dont l’utilisation a été examinée et activée. Une source non examinée n’est utilisée dans aucun mode, même si elle produirait plus de résultats.",
        ),
        tx(
          "When two postings describe the same role, Scout keeps one and links the duplicate, so that you are never contacted about, or applied to, the same role twice.",
          "Lorsque deux offres décrivent le même poste, Scout en conserve une et relie le doublon, afin que vous ne soyez jamais contacté ni candidat deux fois pour le même poste.",
        ),
      ]),
    ],
  }
}

export function resumeSection(context: PolicyContext, text: PolicyText): PolicySection {
  const { tx } = text
  const resume = context.evidence.resume
  const number = 6
  return {
    key: "resume_use",
    number,
    title: tx("CV selection, tailoring limits, and prohibition on invented claims", "Choix du CV, limites d’adaptation et interdiction des affirmations inventées"),
    summary: tx("Which resume Scout may use and how far it may adapt it.", "Quel CV Scout peut utiliser et jusqu’où il peut l’adapter."),
    blocks: [
      paragraph(
        tx(
          "Your resume is the document employers rely on most. Scout keeps it under strict control: it may use only a resume you approved, it may adapt that resume only within the facts you confirmed, and it never sends a different file from the one whose content you approved.",
          "Votre CV est le document sur lequel les employeurs s’appuient le plus. Scout le garde sous contrôle strict : il ne peut utiliser qu’un CV que vous avez approuvé, ne peut l’adapter que dans les limites des faits que vous avez confirmés, et n’envoie jamais un fichier différent de celui dont vous avez approuvé le contenu.",
        ),
      ),
      facts([
        [tx("Approved master resume", "CV principal approuvé"), resume ? tx("Approved by you", "Approuvé par vous") : tx("None approved", "Aucun approuvé")],
        [tx("Content fingerprint", "Empreinte du contenu"), resume ? shortHash(resume.contentHash) : tx("Not available", "Non disponible")],
        [
          tx("Tailored resumes", "CV adaptés"),
          tx("Not available yet. Only the approved master resume can be used", "Pas encore disponibles. Seul le CV principal approuvé peut être utilisé"),
        ],
      ]),
      rules(number, [
        resume
          ? tx(
              `The approved master resume with fingerprint ${shortHash(resume.contentHash)} is the only resume Scout may attach or reference. A resume version you have not approved is never sent.`,
              `Le CV principal approuvé d’empreinte ${shortHash(resume.contentHash)} est le seul CV que Scout peut joindre ou mentionner. Une version de CV que vous n’avez pas approuvée n’est jamais envoyée.`,
            )
          : tx(
              "No resume is approved, so Scout may not attach or reference a resume.",
              "Aucun CV n’est approuvé : Scout ne peut donc ni joindre ni mentionner de CV.",
            ),
        tx(
          "If your professional profile changes after approval, the approved resume is invalidated and cannot be used until you approve a resume that matches the current profile.",
          "Si votre profil professionnel change après l’approbation, le CV approuvé est invalidé et ne peut plus être utilisé jusqu’à ce que vous approuviez un CV conforme au profil actuel.",
        ),
        tx(
          "Tailoring, once it is available, may select, reorder, and reword confirmed facts. It may never add an employer, title, date, degree, certification, metric, tool, or responsibility that the confirmed evidence does not contain.",
          "L’adaptation, une fois disponible, pourra sélectionner, réordonner et reformuler des faits confirmés. Elle ne pourra jamais ajouter un employeur, un intitulé, une date, un diplôme, une certification, un chiffre, un outil ou une responsabilité absents des preuves confirmées.",
        ),
        tx(
          "Every tailored resume will pass the same claim check as the master resume, and will need your approval before first use. No action class in this policy allows Scout to tailor and send a resume without you.",
          "Chaque CV adapté passera le même contrôle des affirmations que le CV principal et nécessitera votre approbation avant sa première utilisation. Aucune catégorie d’action de cette politique ne permet à Scout d’adapter et d’envoyer un CV sans vous.",
        ),
        tx(
          "Scout uploads or attaches a resume only as part of an action you approved, or within a granted action class that explicitly includes it. No current action class includes it.",
          "Scout ne téléverse ou ne joint un CV que dans le cadre d’une action que vous avez approuvée, ou d’une catégorie d’action accordée qui l’inclut explicitement. Aucune catégorie d’action actuelle ne l’inclut.",
        ),
        tx(
          "Scout sends the exact approved file whose content fingerprint is recorded, never a re-rendered copy with different content.",
          "Scout envoie exactement le fichier approuvé dont l’empreinte est enregistrée, jamais une copie régénérée au contenu différent.",
        ),
      ]),
    ],
  }
}
