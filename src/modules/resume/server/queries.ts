import "server-only"
import type { ResumeSubject } from "@/modules/resume/@types"
import { getResumeService } from "@/modules/resume/server/resume"

export function getMasterResumeGate(userId: string) {
  return getResumeService().getGate(userId)
}

export function getMasterResumeOverview(userId: string) {
  return getResumeService().getOverview(userId)
}

export function getMasterResumeVersion(userId: string, input: unknown) {
  return getResumeService().getVersion(userId, input)
}

export function getMasterResumeDownload(userId: string, input: unknown) {
  return getResumeService().getDownload(userId, input)
}

export function getMasterResumeRunAccess(userId: string, input: unknown) {
  return getResumeService().getRunAccess(userId, input)
}

export function getMasterResumePreview(userId: string, input: unknown) {
  return getResumeService().getPreview(userId, input)
}

export function getMasterResumeTemplatePreview(subject: ResumeSubject, input: unknown) {
  return getResumeService().getTemplatePreview(subject, input)
}
