import { policyFileRoute, agreementFileRoute } from "@/modules/onboarding/constants/routes"
import { RESUME_ROUTES } from "@/modules/resume/constants/resume"
import type { OverviewAside, OverviewDocument, OverviewTool } from "@/modules/workspace/@types"
import type { FeedSources } from "@/modules/workspace/server/overview-feed"

function toolsOf({ connections, toolNameOf }: FeedSources): OverviewTool[] {
  return connections.tools
    .flatMap(({ tool, latest }) =>
      latest?.decision === "connected"
        ? [{ toolkit: tool.toolkit, name: toolNameOf(tool.toolkit), access: latest.access, connectedAt: latest.createdAt }]
        : [],
    )
    .sort((a, b) => a.name.localeCompare(b.name))
}

function resumeOf({ resumeGate }: FeedSources): OverviewDocument | null {
  if (resumeGate.state !== "approved" || !resumeGate.approval) return null
  return {
    kind: "resume",
    href: RESUME_ROUTES.preview(resumeGate.approval.resumeVersionId),
    version: null,
    at: resumeGate.approval.approvedAt,
    draft: false,
    opensInline: true,
  }
}

function policyOf({ policy }: FeedSources): OverviewDocument | null {
  if (!policy?.approval || !policy.current) return null
  return {
    kind: "policy",
    href: policyFileRoute(policy.approval.policyVersionId),
    version: String(policy.approval.policyVersion),
    at: policy.approval.createdAt,
    draft: false,
    opensInline: false,
  }
}

function agreementOf({ agreement }: FeedSources): OverviewDocument | null {
  const acceptance = agreement?.acceptance
  if (!acceptance || acceptance.revocation) return null
  return {
    kind: "agreement",
    href: agreementFileRoute(acceptance.documentVersion),
    version: acceptance.documentVersion,
    at: acceptance.acceptedAt,
    draft: acceptance.documentStatus === "draft",
    opensInline: false,
  }
}

export function toOverviewAside(sources: FeedSources): OverviewAside {
  return {
    tools: toolsOf(sources),
    documents: [resumeOf(sources), policyOf(sources), agreementOf(sources)].filter(
      (document): document is OverviewDocument => document !== null,
    ),
  }
}
