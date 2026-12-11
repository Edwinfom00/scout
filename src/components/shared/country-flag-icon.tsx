"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type FlagModule = typeof import("country-flag-icons/react/3x2");

type FlagComponent = FlagModule["FR"];

let pending: Promise<FlagModule> | null = null;

let loaded: FlagModule | null = null;

function loadFlags() {
  pending ??= import("country-flag-icons/react/3x2").then((module) => {
    loaded = module;
    return module;
  });
  return pending;
}

type CountryFlagIconProps = {
  country: string | null;
  className?: string;
};

const FLAG_CLASS =
  "inline-block h-3! w-[18px]! shrink-0 overflow-hidden rounded-[2px] ring-1 ring-foreground/10";

export function CountryFlagIcon({ country, className }: CountryFlagIconProps) {
  const [flags, setFlags] = useState<FlagModule | null>(loaded);

  useEffect(() => {
    if (flags !== null || country === null) return;
    let active = true;
    void loadFlags().then((module) => {
      if (active) setFlags(module);
    });
    return () => {
      active = false;
    };
  }, [flags, country]);

  const Flag =
    country && flags
      ? (flags as unknown as Record<string, FlagComponent | undefined>)[country]
      : undefined;
  if (!Flag)
    return (
      <span
        aria-hidden="true"
        className={cn(FLAG_CLASS, "bg-muted", className)}
      />
    );
  return <Flag aria-hidden="true" className={cn(FLAG_CLASS, className)} />;
}
