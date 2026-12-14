import { ComposioToolkit, type CuratedToolkit } from "@/lib/composio/toolkits";

export const CURATED_TOOL_NAMES: Record<CuratedToolkit, string> = {
  [ComposioToolkit.Gmail]: "Gmail",
  [ComposioToolkit.Outlook]: "Outlook",
  [ComposioToolkit.GoogleCalendar]: "Google Calendar",
  [ComposioToolkit.GitHub]: "GitHub",
  [ComposioToolkit.Slack]: "Slack",
  [ComposioToolkit.LinkedIn]: "LinkedIn",
};

export const AGENT_AUTHORED_EVENTS = ["agent_activated"] as const;
