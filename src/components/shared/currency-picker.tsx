"use client";

import { useMemo, useState } from "react";
import { CheckIcon, ChevronDownIcon, CoinsIcon } from "lucide-react";
import { CountryFlagIcon } from "@/components/shared/country-flag-icon";
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type CurrencyPickerOption = {
  code: string;
  name: string;
  flag: string | null;
};

type CurrencyPickerLabels = {
  trigger: string;
  placeholder: string;
  search: string;
  empty: string;
  suggested: string;
  all: string;
};

type CurrencyPickerProps = {
  id?: string;
  options: readonly CurrencyPickerOption[];
  suggested: readonly string[];
  value: string;
  locale: string;
  labels: CurrencyPickerLabels;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  onSelect: (code: string) => void;
};

type CurrencyEntry = CurrencyPickerOption & { label: string; symbol: string };

export function currencySymbol(locale: string, currency: string) {
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    }).formatToParts(0);
    return parts.find((part) => part.type === "currency")?.value ?? currency;
  } catch {
    return currency;
  }
}

function useCurrencyEntries(
  options: readonly CurrencyPickerOption[],
  suggested: readonly string[],
  locale: string,
) {
  return useMemo(() => {
    const names = new Intl.DisplayNames([locale], {
      type: "currency",
      fallback: "none",
    });
    const entries = new Map<string, CurrencyEntry>(
      options.map((option) => [
        option.code,
        {
          ...option,
          label: names.of(option.code) ?? option.name,
          symbol: currencySymbol(locale, option.code),
        },
      ]),
    );
    const featured = suggested
      .map((code) => entries.get(code))
      .filter((entry): entry is CurrencyEntry => entry !== undefined);
    const featuredCodes = new Set(featured.map((entry) => entry.code));
    return {
      entries,
      featured,
      others: [...entries.values()]
        .filter((entry) => !featuredCodes.has(entry.code))
        .sort((a, b) => a.code.localeCompare(b.code)),
    };
  }, [options, suggested, locale]);
}

function CurrencyItem({
  entry,
  selected,
  onSelect,
}: {
  entry: CurrencyEntry;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <CommandItem
      value={`${entry.code} ${entry.label} ${entry.name}`}
      data-checked={selected}
      onSelect={onSelect}
      className="gap-2.5 rounded-md px-2 py-1.5 text-[13px]">
      <CountryFlagIcon country={entry.flag} />
      <span className="w-9 shrink-0 font-mono text-[11px] font-medium text-muted-foreground">
        {entry.code}
      </span>
      <span className="min-w-0 flex-1 truncate first-letter:uppercase">
        {entry.label}
      </span>
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {entry.symbol}
      </span>
      <CheckIcon
        aria-hidden="true"
        className={cn("size-3.5 shrink-0 text-brand", !selected && "invisible")}
      />
    </CommandItem>
  );
}

export function CurrencyPicker({
  id,
  options,
  suggested,
  value,
  locale,
  labels,
  disabled = false,
  invalid = false,
  describedBy,
  onSelect,
}: CurrencyPickerProps) {
  const [open, setOpen] = useState(false);
  const { entries, featured, others } = useCurrencyEntries(
    options,
    suggested,
    locale,
  );
  const current = entries.get(value);

  const pick = (code: string) => {
    onSelect(code);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        render={
          <button
            id={id}
            type="button"
            aria-label={labels.trigger}
            aria-describedby={describedBy}
            data-invalid={invalid}
            className={cn(
              PROPERTY_PILL_CLASS,
              "h-8 max-w-72 pr-2",
              !current && "text-muted-foreground",
            )}
          />
        }>
        {current ? (
          <CountryFlagIcon country={current.flag} />
        ) : (
          <CoinsIcon aria-hidden="true" />
        )}
        <span>
          {current ? (
            <>
              <span className="font-mono text-[11px]">{current.code}</span>
              <span className="text-muted-foreground"> · </span>
              <span className="first-letter:uppercase">{current.label}</span>
              <span className="text-muted-foreground"> ({current.symbol})</span>
            </>
          ) : (
            labels.placeholder
          )}
        </span>
        <ChevronDownIcon aria-hidden="true" className="text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 gap-0 rounded-md p-0">
        <Command className="rounded-md bg-transparent">
          <CommandInput placeholder={labels.search} />
          <CommandList className="max-h-80">
            <CommandEmpty className="py-4 text-xs text-muted-foreground">
              {labels.empty}
            </CommandEmpty>
            {featured.length > 0 ? (
              <>
                <CommandGroup heading={labels.suggested}>
                  {featured.map((entry) => (
                    <CurrencyItem
                      key={entry.code}
                      entry={entry}
                      selected={entry.code === value}
                      onSelect={() => pick(entry.code)}
                    />
                  ))}
                </CommandGroup>
                <CommandSeparator />
              </>
            ) : null}
            <CommandGroup heading={labels.all}>
              {others.map((entry) => (
                <CurrencyItem
                  key={entry.code}
                  entry={entry}
                  selected={entry.code === value}
                  onSelect={() => pick(entry.code)}
                />
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
