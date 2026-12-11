import type { TemplateKey, TemplateLanguage, TemplateText } from "@/modules/templates/@types"

export const STARTER_TEMPLATES: Record<TemplateKey, Record<TemplateLanguage, TemplateText>> = {
  recruiter_outreach: {
    en: {
      subject: "{{role_title}} opportunities at {{company_name}}",
      body: "Hello {{recipient_name}},\n\nI am {{my_name}}, {{my_headline}}. I am interested in {{role_title}} roles at {{company_name}} and would value a short conversation about your current needs.\n\nI can share my resume and answer any questions.\n\nBest regards,\n{{my_name}}",
    },
    fr: {
      subject: "Opportunités de {{role_title}} chez {{company_name}}",
      body: "Bonjour {{recipient_name}},\n\nJe suis {{my_name}}, {{my_headline}}. Les postes de {{role_title}} chez {{company_name}} m'intéressent et j'aimerais échanger brièvement sur vos besoins actuels.\n\nJe peux vous transmettre mon CV et répondre à vos questions.\n\nBien cordialement,\n{{my_name}}",
    },
  },
  application_cover_note: {
    en: {
      subject: "Application for {{role_title}}",
      body: "Hello {{recipient_name}},\n\nPlease find my application for the {{role_title}} position at {{company_name}}. As {{my_headline}}, I believe my experience matches what the role requires.\n\nMy resume is attached. Thank you for considering my application.\n\nBest regards,\n{{my_name}}",
    },
    fr: {
      subject: "Candidature au poste de {{role_title}}",
      body: "Bonjour {{recipient_name}},\n\nVeuillez trouver ma candidature au poste de {{role_title}} chez {{company_name}}. En tant que {{my_headline}}, je pense que mon expérience correspond aux exigences du poste.\n\nMon CV est joint. Merci de l'attention portée à ma candidature.\n\nBien cordialement,\n{{my_name}}",
    },
  },
  follow_up: {
    en: {
      subject: "Following up on {{role_title}}",
      body: "Hello {{recipient_name}},\n\nI am following up on my application for the {{role_title}} position at {{company_name}}. I remain very interested and would be glad to provide any further information.\n\nBest regards,\n{{my_name}}",
    },
    fr: {
      subject: "Suivi de ma candidature : {{role_title}}",
      body: "Bonjour {{recipient_name}},\n\nJe reviens vers vous au sujet de ma candidature au poste de {{role_title}} chez {{company_name}}. Ce poste m'intéresse toujours vivement et je reste disponible pour tout complément d'information.\n\nBien cordialement,\n{{my_name}}",
    },
  },
  interview_thank_you: {
    en: {
      subject: "Thank you for the {{role_title}} interview",
      body: "Hello {{recipient_name}},\n\nThank you for taking the time to speak with me about the {{role_title}} position at {{company_name}}. I enjoyed our conversation and remain very interested in the role.\n\nBest regards,\n{{my_name}}",
    },
    fr: {
      subject: "Merci pour l'entretien : {{role_title}}",
      body: "Bonjour {{recipient_name}},\n\nMerci d'avoir pris le temps d'échanger avec moi au sujet du poste de {{role_title}} chez {{company_name}}. J'ai apprécié notre conversation et ce poste m'intéresse toujours vivement.\n\nBien cordialement,\n{{my_name}}",
    },
  },
}
