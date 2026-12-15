export const WORKSPACE_ROUTES = {
  overview: "/overview",
  opportunities: "/opportunities",
  searchHistory: "/opportunities/history",
  settings: "/settings",
} as const;

export const SETTINGS_EDIT_PARAM = "edit";

export function settingsHref(stage?: string) {
  if (!stage) return WORKSPACE_ROUTES.settings;
  return `${WORKSPACE_ROUTES.settings}?${new URLSearchParams({ [SETTINGS_EDIT_PARAM]: stage }).toString()}`;
}

export function opportunityHref(opportunityId: string) {
  return `${WORKSPACE_ROUTES.opportunities}/${encodeURIComponent(opportunityId)}`;
}
