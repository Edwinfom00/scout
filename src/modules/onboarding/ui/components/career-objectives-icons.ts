import {
  BriefcaseBusinessIcon,
  CalendarClockIcon,
  ClockIcon,
  FileSignatureIcon,
  GraduationCapIcon,
  HourglassIcon,
  LaptopIcon,
} from "lucide-react"
import type { TargetEmploymentType } from "@/modules/targeting/@types"

export const EMPLOYMENT_ICONS: Record<TargetEmploymentType, typeof BriefcaseBusinessIcon> = {
  full_time: BriefcaseBusinessIcon,
  part_time: ClockIcon,
  contract: FileSignatureIcon,
  freelance: LaptopIcon,
  temporary: HourglassIcon,
  internship: GraduationCapIcon,
  apprenticeship: CalendarClockIcon,
}
