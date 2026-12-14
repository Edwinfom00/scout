import { useTranslations } from "next-intl";
import { settingsHref } from "@/components/workspace/workspace-routes";
import { Link } from "@/i18n/navigation";
import type { OverviewSearchFocus } from "@/modules/workspace/@types";
import { OVERVIEW_CARD_LINK_CLASS } from "@/modules/workspace/constants/overview";

const VISIBLE_ITEMS = 2;

type FocusRowProps = {
  label: string;
  value: string;
  extra: number;
};

function FocusRow({ label, value, extra }: FocusRowProps) {
  const t = useTranslations("workspace.overview.sidebar");

  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="flex items-baseline gap-1.5 text-sm text-foreground">
        <span className="min-w-0 truncate">{value}</span>
        {extra > 0 ? (
          <span className="shrink-0 text-xs font-medium text-brand">
            {t("moreCount", { count: extra })}
          </span>
        ) : null}
      </dd>
    </div>
  );
}

function summaryOf(items: readonly string[], empty: string) {
  return {
    value: items.length > 0 ? items.slice(0, VISIBLE_ITEMS).join(", ") : empty,
    extra: Math.max(items.length - VISIBLE_ITEMS, 0),
  };
}

export function OverviewSearchFocusCard({
  focus,
}: {
  focus: OverviewSearchFocus;
}) {
  const t = useTranslations("workspace.overview.sidebar");
  const empty = t("notSet");
  const arrangements = focus.arrangements.map((arrangement) =>
    t(`arrangements.${arrangement}`),
  );

  return (
    <Link
      href={settingsHref("career_objectives")}
      aria-labelledby="overview-search-focus"
      className={`${OVERVIEW_CARD_LINK_CLASS} block p-4`}>
      <h2
        id="overview-search-focus"
        className="text-sm font-semibold text-foreground group-hover/card:underline">
        {t("searchFocus")}
      </h2>
      <dl className="mt-3 flex flex-col gap-3">
        <FocusRow label={t("roles")} {...summaryOf(focus.roles, empty)} />
        <FocusRow label={t("places")} {...summaryOf(focus.places, empty)} />
        <FocusRow
          label={t("workArrangements")}
          value={arrangements.length > 0 ? arrangements.join(" · ") : empty}
          extra={0}
        />
        <div className="flex items-center justify-between border-t pt-3">
          <dt className="text-xs text-muted-foreground">{t("skills")}</dt>
          <dd className="text-base font-semibold text-brand tabular-nums">
            {focus.skillCount}
          </dd>
        </div>
      </dl>
    </Link>
  );
}
