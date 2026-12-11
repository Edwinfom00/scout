import type { IconType } from "react-icons";
import { FaGithub, FaLinkedin, FaSlack } from "react-icons/fa";
import { PiMicrosoftOutlookLogoFill } from "react-icons/pi";
import { SiGmail, SiGooglecalendar } from "react-icons/si";
import { cn } from "@/lib/utils";
import type { ComposioToolkit } from "@/lib/composio/toolkits";

type ToolBrand = {
  name: string;
  icon: IconType;
  tone: string;
};

export const TOOL_BRANDS: Record<ComposioToolkit, ToolBrand> = {
  linkedin: {
    name: "LinkedIn",
    icon: FaLinkedin,
    tone: "text-[#0A66C2] bg-[#0A66C2]/10 dark:text-[#4c9be8]",
  },
  gmail: {
    name: "Gmail",
    icon: SiGmail,
    tone: "text-[#EA4335] bg-[#EA4335]/10",
  },
  outlook: {
    name: "Outlook",
    icon: PiMicrosoftOutlookLogoFill,
    tone: "text-[#0078D4] bg-[#0078D4]/10 dark:text-[#3b9ce8]",
  },
  googlecalendar: {
    name: "Google Calendar",
    icon: SiGooglecalendar,
    tone: "text-[#4285F4] bg-[#4285F4]/10",
  },
  github: {
    name: "GitHub",
    icon: FaGithub,
    tone: "text-foreground bg-foreground/[0.07]",
  },
  slack: {
    name: "Slack",
    icon: FaSlack,
    tone: "text-[#611F69] bg-[#611F69]/10 dark:text-[#e3a3e8] dark:bg-[#e3a3e8]/10",
  },
};

type ToolLogoProps = {
  toolkit: ComposioToolkit;
  size?: "sm" | "md";
  className?: string;
};

export function ToolLogo({ toolkit, size = "md", className }: ToolLogoProps) {
  const brand = TOOL_BRANDS[toolkit];
  const Icon = brand.icon;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl",
        size === "md" ? "size-11 [&>svg]:size-5.5" : "size-9 [&>svg]:size-4.5",
        brand.tone,
        className,
      )}>
      <Icon />
    </span>
  );
}
