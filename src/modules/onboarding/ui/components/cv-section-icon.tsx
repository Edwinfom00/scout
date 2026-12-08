import {
  AwardIcon,
  BriefcaseBusinessIcon,
  FolderKanbanIcon,
  GraduationCapIcon,
  LanguagesIcon,
  Link2Icon,
  UserRoundIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react"
import type { CvReviewSection } from "@/modules/onboarding/hooks/cv-import-merge"

export const CV_SECTION_ICONS: Record<CvReviewSection, LucideIcon> = {
  profile: UserRoundIcon,
  experiences: BriefcaseBusinessIcon,
  education: GraduationCapIcon,
  skills: WrenchIcon,
  projects: FolderKanbanIcon,
  languages: LanguagesIcon,
  certifications: AwardIcon,
  links: Link2Icon,
}
