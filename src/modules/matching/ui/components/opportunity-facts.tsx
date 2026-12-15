import {
  BanknoteIcon,
  BriefcaseBusinessIcon,
  BuildingIcon,
  GaugeIcon,
  MapPinIcon,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { OpportunityCard } from "@/modules/matching/@types";
import { salaryDisplayOf } from "@/modules/matching/hooks/opportunity-display";

function useAmount() {
  const format = useFormatter();
  return (amount: number, currency: string) => {
    try {
      return format.number(amount, {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      });
    } catch {
      return `${format.number(amount, { maximumFractionDigits: 0 })} ${currency}`;
    }
  };
}

export function useSalaryText() {
  const t = useTranslations("matching");
  const amount = useAmount();
  return (salary: OpportunityCard["salary"]) => {
    const display = salaryDisplayOf(salary);
    if (display.kind === "unpublished") return t("card.salary.unpublished");
    const minimum =
      display.minimum === null ? "" : amount(display.minimum, display.currency);
    const maximum =
      display.maximum === null ? "" : amount(display.maximum, display.currency);
    const value =
      display.kind === "range"
        ? t("card.salary.range", { minimum, maximum })
        : display.kind === "exact"
          ? minimum
          : display.kind === "from"
            ? t("card.salary.from", { amount: minimum })
            : t("card.salary.upTo", { amount: maximum });
    const period = display.period
      ? t(`payPeriods.${display.period as "year"}`)
      : t("card.salary.periodUnknown");
    return t("card.salary.withPeriod", { amount: value, period });
  };
}

type Fact = {
  key: string;
  icon: typeof MapPinIcon;
  text: string;
  muted: boolean;
};

const MOBILE_SUMMARY_FACTS = 2;

export function OpportunityFacts({ card, collapsedOnMobile = false }: { card: OpportunityCard; collapsedOnMobile?: boolean }) {
  const t = useTranslations("matching");
  const salaryText = useSalaryText();
  const facts: Fact[] = [
    {
      key: "places",
      icon: MapPinIcon,
      text:
        card.places.length > 0
          ? card.places.join(" · ")
          : t("card.placesNotStated"),
      muted: card.places.length === 0,
    },
    {
      key: "workplace",
      icon: BuildingIcon,
      text: t(`workplaceModes.${card.workplaceMode}`),
      muted: card.workplaceMode === "unspecified",
    },
    {
      key: "employment",
      icon: BriefcaseBusinessIcon,
      text: card.employmentType
        ? t(`employmentTypes.${card.employmentType as "full_time"}`)
        : t("card.employmentNotStated"),
      muted: card.employmentType === null,
    },
    {
      key: "seniority",
      icon: GaugeIcon,
      text: card.seniority
        ? t(`seniority.${card.seniority as "mid"}`)
        : t("card.seniorityNotStated"),
      muted: card.seniority === null,
    },
    {
      key: "salary",
      icon: BanknoteIcon,
      text: salaryText(card.salary),
      muted: salaryDisplayOf(card.salary).kind === "unpublished",
    },
  ];

  return (
    <ul
      className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs"
      aria-label={t("card.factsLabel")}>
      {facts.map(({ key, icon: Icon, text, muted }, index) => (
        <li
          key={key}
          className={cn(
            "flex min-w-0 items-center gap-1.5",
            muted ? "text-muted-foreground" : "text-foreground",
            collapsedOnMobile && index >= MOBILE_SUMMARY_FACTS && "max-sm:hidden",
          )}>
          <Icon
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden
          />
          <span className="min-w-0 truncate">{text}</span>
        </li>
      ))}
    </ul>
  );
}
