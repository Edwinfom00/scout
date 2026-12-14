import {
  DownloadIcon,
  ExternalLinkIcon,
  FileSignatureIcon,
  FileTextIcon,
  ScaleIcon,
  type LucideIcon,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type {
  OverviewDocument,
  OverviewDocumentKind,
} from "@/modules/workspace/@types";

const DOCUMENT_ICONS: Record<OverviewDocumentKind, LucideIcon> = {
  resume: FileTextIcon,
  policy: ScaleIcon,
  agreement: FileSignatureIcon,
};

function DocumentRow({ document }: { document: OverviewDocument }) {
  const t = useTranslations("workspace.overview.aside");
  const format = useFormatter();
  const Icon = DOCUMENT_ICONS[document.kind];
  const ActionIcon = document.opensInline ? ExternalLinkIcon : DownloadIcon;
  const date = format.dateTime(document.at, { dateStyle: "medium" });
  const title = t(`documents.${document.kind}`);

  return (
    <li>
      <a
        href={document.href}
        target={document.opensInline ? "_blank" : undefined}
        rel={document.opensInline ? "noopener" : undefined}
        download={document.opensInline ? undefined : true}
        aria-label={t(
          document.opensInline ? "openDocument" : "downloadDocument",
          { document: title },
        )}
        className="group -mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand"
          aria-hidden>
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm text-foreground">{title}</span>
            {document.draft ? (
              <span className="shrink-0 rounded-sm bg-muted px-1 text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                {t("draft")}
              </span>
            ) : null}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {document.version
              ? t("approvedVersion", { date, version: document.version })
              : t("approvedOn", { date })}
          </span>
        </span>
        <ActionIcon
          className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
          aria-hidden
        />
      </a>
    </li>
  );
}

export function OverviewDocumentsCard({
  documents,
}: {
  documents: readonly OverviewDocument[];
}) {
  const t = useTranslations("workspace.overview.aside");

  return (
    <section
      aria-labelledby="overview-documents"
      className="rounded-md bg-card p-4 ring-1 ring-foreground/10">
      <h2
        id="overview-documents"
        className="text-sm font-semibold text-foreground">
        {t("documentsTitle")}
      </h2>
      {documents.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-1">
          {documents.map((document) => (
            <DocumentRow key={document.kind} document={document} />
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">
          {t("documentsEmpty")}
        </p>
      )}
    </section>
  );
}
