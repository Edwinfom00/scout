"use client";

import { useState } from "react";
import {
  BanknoteIcon,
  CalendarRangeIcon,
  CircleAlertIcon,
  PlusIcon,
  XIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  CurrencyPicker,
  currencySymbol,
} from "@/components/shared/currency-picker";
import { CountryFlagIcon } from "@/components/shared/country-flag-icon";
import { PropertyPicker } from "@/components/shared/property-picker";
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import type {
  CareerObjectivesIssue,
  CareerObjectivesIssues,
  PayPeriod,
  UnpublishedPayHandling,
} from "@/modules/targeting/@types";
import {
  CAREER_OBJECTIVES_LIMITS,
  PAY_PERIODS,
  UNPUBLISHED_PAY_HANDLING,
} from "@/modules/targeting/constants/objectives";
import type { CurrencyChoices } from "@/modules/onboarding/@types";
import {
  issueWithin,
  parseAmount,
  type DraftCompensation,
} from "@/modules/onboarding/hooks/career-objectives-draft";
import { useIssueText } from "@/modules/onboarding/ui/components/career-objectives-fields";
import { formatMoney } from "@/modules/onboarding/ui/components/career-objectives-format";
import { ProfileEntryDialog } from "@/modules/onboarding/ui/components/profile-entry-dialog";

type PayIssues = Partial<
  Record<"currency" | "minimum" | "target", CareerObjectivesIssue>
>;

const MINIMUM_ID = "career-pay-minimum";

function validatePay(
  pay: DraftCompensation,
  currencies: CurrencyChoices,
): PayIssues {
  const issues: PayIssues = {};
  if (!currencies.options.some((option) => option.code === pay.currency))
    issues.currency = "unknown_currency";
  const minimum = parseAmount(pay.minimum);
  const target = parseAmount(pay.target);
  const inRange = (value: number) =>
    value >= CAREER_OBJECTIVES_LIMITS.amountMin &&
    value <= CAREER_OBJECTIVES_LIMITS.amountMax;
  if (minimum === null) issues.minimum = "required";
  else if (Number.isNaN(minimum)) issues.minimum = "invalid_value";
  else if (!inRange(minimum)) issues.minimum = "amount_out_of_range";
  if (target !== null && Number.isNaN(target)) issues.target = "invalid_value";
  else if (target !== null && !inRange(target))
    issues.target = "amount_out_of_range";
  else if (
    target !== null &&
    minimum !== null &&
    !Number.isNaN(minimum) &&
    target < minimum
  )
    issues.target = "range_inverted";
  return issues;
}

type CareerPaySectionProps = {
  enabled: boolean;
  compensation: DraftCompensation;
  currencies: CurrencyChoices;
  issues: CareerObjectivesIssues;
  disabled: boolean;
  onSave: (compensation: DraftCompensation) => void;
  onRemove: () => void;
};

export function CareerPaySection({
  enabled,
  compensation,
  currencies,
  issues,
  disabled,
  onSave,
  onRemove,
}: CareerPaySectionProps) {
  const t = useTranslations("onboarding.careerObjectives");
  const issueText = useIssueText();
  const locale = useLocale();
  const [draft, setDraft] = useState<DraftCompensation | null>(null);
  const [payIssues, setPayIssues] = useState<PayIssues>({});
  const [submitted, setSubmitted] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const unavailable = currencies.state === "unavailable";
  const serverIssue = issueWithin(issues, "compensation");
  const minimum = formatMoney(
    locale,
    compensation.currency,
    compensation.minimum,
  );
  const target = formatMoney(
    locale,
    compensation.currency,
    compensation.target,
  );

  const open = () => {
    setDraft({
      ...compensation,
      currency: compensation.currency || currencies.suggested[0] || "",
    });
    setPayIssues({});
    setSubmitted(false);
  };

  const close = () => {
    setDraft(null);
    setIsConfirmOpen(false);
  };

  const change = (patch: Partial<DraftCompensation>) => {
    if (draft === null) return;
    const next = { ...draft, ...patch };
    setDraft(next);
    if (submitted) setPayIssues(validatePay(next, currencies));
  };

  const requestClose = () => {
    if (
      draft !== null &&
      JSON.stringify(draft) !== JSON.stringify(compensation)
    )
      setIsConfirmOpen(true);
    else close();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (draft === null) return;
    const found = validatePay(draft, currencies);
    setSubmitted(true);
    setPayIssues(found);
    if (Object.keys(found).length > 0) {
      document
        .getElementById(found.currency ? "career-pay-currency" : MINIMUM_ID)
        ?.focus();
      return;
    }
    onSave(draft);
    close();
  };

  const summaryTitle = minimum
    ? target
      ? t("pay.previewRange", {
          minimum,
          target,
          period: t(`pay.per.${compensation.period}`),
        })
      : t("pay.previewMinimum", {
          minimum,
          period: t(`pay.per.${compensation.period}`),
        })
    : t("pay.incomplete");

  return (
    <div className="flex flex-col gap-3">
      {enabled ? (
        <div className="group relative overflow-hidden rounded-md border">
          <button
            type="button"
            disabled={disabled}
            onClick={open}
            className="flex min-h-12 w-full min-w-0 items-center gap-3 py-2 pr-11 pl-3 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50">
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-3.5",
                serverIssue && "bg-destructive/10 text-destructive",
              )}>
              {serverIssue ? (
                <CircleAlertIcon aria-hidden="true" />
              ) : (
                <BanknoteIcon aria-hidden="true" />
              )}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium tabular-nums">
                {summaryTitle}
              </span>
              {serverIssue ? (
                <span className="text-xs text-destructive">
                  {issueText(serverIssue)}
                </span>
              ) : (
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                  {compensation.currency ? (
                    <>
                      <CountryFlagIcon
                        country={currencies.options.find((option) => option.code === compensation.currency)?.flag ?? null}
                      />
                      <span className="font-mono text-[11px]">{compensation.currency}</span>
                      <span aria-hidden="true">·</span>
                    </>
                  ) : null}
                  <span className="truncate">{t(`pay.unpublishedShort.${compensation.unpublished}`)}</span>
                </span>
              )}
            </span>
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-sm:opacity-100"
            aria-label={t("pay.remove")}
            disabled={disabled}
            onClick={onRemove}>
            <XIcon />
          </Button>
        </div>
      ) : (
        <p className="rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">
          {unavailable ? t("pay.currenciesUnavailable") : t("pay.empty")}
        </p>
      )}
      {enabled ? null : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start rounded-md"
          disabled={disabled || unavailable}
          onClick={open}>
          <PlusIcon data-icon="inline-start" />
          {t("pay.toggle")}
        </Button>
      )}

      <ProfileEntryDialog
        open={draft !== null}
        title={enabled ? t("pay.dialog.editTitle") : t("pay.dialog.newTitle")}
        description={t("pay.description")}
        breadcrumb={t("roles.dialog.breadcrumb")}
        titleFieldId={MINIMUM_ID}
        isExpanded={isExpanded}
        onToggleExpanded={() => setIsExpanded((expanded) => !expanded)}
        onRequestClose={requestClose}
        isNew={false}
        isConfirmOpen={isConfirmOpen}
        onConfirmOpenChange={setIsConfirmOpen}
        onSaveDraft={close}
        onDiscard={close}
        busy={false}>
        {draft ? (
          <form
            noValidate
            onSubmit={submit}
            className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pt-2 pb-4 max-sm:px-4 [&>*]:shrink-0">
              <PayFields
                draft={draft}
                currencies={currencies}
                issues={payIssues}
                locale={locale}
                onChange={change}
              />
            </div>
            <div className="flex flex-row items-center justify-end gap-3 border-t px-4 py-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-md max-sm:hidden"
                onClick={requestClose}>
                {t("roles.dialog.cancel")}
              </Button>
              <Button
                type="submit"
                size="sm"
                className="rounded-md max-sm:h-9 max-sm:px-4">
                {enabled ? t("roles.dialog.save") : t("pay.dialog.add")}
              </Button>
            </div>
          </form>
        ) : null}
      </ProfileEntryDialog>
    </div>
  );
}

type PayFieldsProps = {
  draft: DraftCompensation;
  currencies: CurrencyChoices;
  issues: PayIssues;
  locale: string;
  onChange: (patch: Partial<DraftCompensation>) => void;
};

function PayFields({
  draft,
  currencies,
  issues,
  locale,
  onChange,
}: PayFieldsProps) {
  const t = useTranslations("onboarding.careerObjectives");
  const issueText = useIssueText();
  const symbol = draft.currency ? currencySymbol(locale, draft.currency) : "¤";
  const per = t(`pay.per.${draft.period}`);
  const minimum = formatMoney(locale, draft.currency, draft.minimum);
  const target = formatMoney(locale, draft.currency, draft.target);

  const amountField = (field: "minimum" | "target") => {
    const issue = issues[field] ?? null;
    return (
      <Field data-invalid={issue !== null}>
        <FieldLabel htmlFor={`career-pay-${field}`}>
          {t(`pay.${field}Label`)}
        </FieldLabel>
        <InputGroup className="h-10 rounded-md">
          <InputGroupAddon className="min-w-6 text-xs">
            {symbol}
          </InputGroupAddon>
          <InputGroupInput
            id={`career-pay-${field}`}
            inputMode="decimal"
            autoComplete="off"
            value={draft[field]}
            placeholder={t(`pay.${field}Placeholder`)}
            aria-invalid={issue !== null}
            aria-describedby={issue ? `career-pay-${field}-issue` : undefined}
            className="tabular-nums"
            onChange={(event) => onChange({ [field]: event.target.value })}
          />
          <InputGroupAddon align="inline-end" className="text-xs font-normal">
            {per}
          </InputGroupAddon>
        </InputGroup>
        <FieldError
          id={`career-pay-${field}-issue`}
          errors={[issue ? { message: issueText(issue) } : undefined]}
        />
      </Field>
    );
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <CurrencyPicker
            id="career-pay-currency"
            options={currencies.options}
            suggested={currencies.suggested}
            value={draft.currency}
            locale={locale}
            invalid={issues.currency !== undefined}
            describedBy={
              issues.currency ? "career-pay-currency-issue" : undefined
            }
            labels={{
              trigger: t("pay.currencyLabel"),
              placeholder: t("pay.currencyPlaceholder"),
              search: t("pay.currencySearch"),
              empty: t("pay.currencyEmpty"),
              suggested: t("pay.suggestedCurrencies"),
              all: t("pay.allCurrencies"),
            }}
            onSelect={(currency) => onChange({ currency })}
          />
          <PropertyPicker
            options={PAY_PERIODS.map((period) => ({
              value: period,
              label: t(`pay.per.${period}`),
            }))}
            selected={draft.period}
            onSelect={(period) => onChange({ period: period as PayPeriod })}
            placeholder={t("pay.periodLegend")}
            emptyText={t("pay.currencyEmpty")}
            render={
              <button
                type="button"
                aria-label={t("pay.periodLegend")}
                className={cn(PROPERTY_PILL_CLASS, "h-8")}
              />
            }>
            <CalendarRangeIcon aria-hidden="true" />
            <span>{per}</span>
          </PropertyPicker>
        </div>
        <FieldError
          id="career-pay-currency-issue"
          errors={[
            issues.currency
              ? { message: issueText(issues.currency) }
              : undefined,
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {amountField("minimum")}
        {amountField("target")}
      </div>
      <FieldDescription className="-mt-2 text-xs">
        {minimum
          ? target
            ? t("pay.previewRange", { minimum, target, period: per })
            : t("pay.previewMinimum", { minimum, period: per })
          : null}{" "}
        {t("pay.noConversion")}
      </FieldDescription>

      <Field>
        <FieldLabel>{t("pay.unpublishedLegend")}</FieldLabel>
        <RadioGroup
          value={draft.unpublished}
          aria-label={t("pay.unpublishedLegend")}
          onValueChange={(value) =>
            onChange({ unpublished: value as UnpublishedPayHandling })
          }
          className="grid gap-2 sm:grid-cols-2">
          {UNPUBLISHED_PAY_HANDLING.map((handling) => (
            <label
              key={handling}
              className="flex cursor-pointer items-start gap-2.5 rounded-md border p-3 text-sm transition-colors hover:bg-muted/40 has-data-checked:border-brand/60 has-data-checked:bg-brand/5">
              <RadioGroupItem value={handling} className="mt-0.5" />
              <span className="flex flex-col gap-0.5">
                <span className="font-medium">
                  {t(`pay.unpublished.${handling}.title`)}
                </span>
                <span className="text-xs text-pretty text-muted-foreground">
                  {t(`pay.unpublished.${handling}.body`)}
                </span>
              </span>
            </label>
          ))}
        </RadioGroup>
      </Field>
    </>
  );
}
