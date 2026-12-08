"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { ProfileAssistError, ProfileAssistState } from "@/modules/onboarding/@types"
import { suggestSkills } from "@/modules/onboarding/server/actions"
import type {
  SkillContextEducation,
  SkillContextRole,
  SkillKind,
  SkillSuggestion,
} from "@/modules/professional-profile/@types"
import {
  SKILL_SUGGESTION_LIMITS,
  SKILL_SUGGESTIONS,
  SOFT_SKILL_SUGGESTIONS,
} from "@/modules/professional-profile/constants/profile"
import { foldText, mentionedIn, skillContextSource } from "@/modules/professional-profile/validators/skill-text"

const QUERY_DEBOUNCE_MS = 450
const PROFILE_DEBOUNCE_MS = 1200
const AI_MIN_QUERY = 2
const LOCAL_RESULTS = 6
const LOCAL_PROFILE_RESULTS = 8

export type SkillContext = {
  headline: string
  roles: readonly SkillContextRole[]
  education: readonly SkillContextEducation[]
}

export type SkillOption = {
  name: string
  kind: SkillKind
  source: "catalog" | "ai"
  basis: SkillSuggestion["basis"]
  reason: string | null
}

type AiState = {
  status: "idle" | "loading" | "ready"
  key: string
  skills: readonly SkillSuggestion[]
  error: ProfileAssistError | null
}

const IDLE: AiState = { status: "idle", key: "", skills: [], error: null }

const CATALOG: readonly { name: string; kind: SkillKind }[] = [
  ...SKILL_SUGGESTIONS.map((name) => ({ name, kind: "hard" as const })),
  ...SOFT_SKILL_SUGGESTIONS.map((name) => ({ name, kind: "soft" as const })),
]

function trimContext({ headline, roles, education }: SkillContext): SkillContext {
  return {
    headline: headline.replace(/\s+/g, " ").trim(),
    roles: roles
      .map((role) => ({
        title: role.title.replace(/\s+/g, " ").trim(),
        summary: role.summary.replace(/\s+/g, " ").trim().slice(0, SKILL_SUGGESTION_LIMITS.contextSummary),
      }))
      .filter((role) => role.title !== "" || role.summary !== "")
      .slice(0, SKILL_SUGGESTION_LIMITS.contextRoles),
    education: education
      .map((entry) => ({
        qualification: entry.qualification.replace(/\s+/g, " ").trim(),
        fieldOfStudy: entry.fieldOfStudy.replace(/\s+/g, " ").trim(),
      }))
      .filter((entry) => entry.qualification !== "")
      .slice(0, SKILL_SUGGESTION_LIMITS.contextEducation),
  }
}

function hasContext(context: SkillContext) {
  return context.headline !== "" || context.roles.length > 0 || context.education.length > 0
}

function useAiSuggestions(enabled: boolean, key: string, debounceMs: number, load: () => Record<string, unknown>) {
  const [state, setState] = useState<AiState>(IDLE)
  const cache = useRef(new Map<string, readonly SkillSuggestion[]>())
  const loadRef = useRef(load)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    if (!enabled || key === "") return
    const cached = cache.current.get(key)
    let cancelled = false
    const timer = setTimeout(
      async () => {
        if (cached) {
          setState({ status: "ready", key, skills: cached, error: null })
          return
        }
        setState((current) => ({ ...current, status: "loading", key, error: null }))
        try {
          const result = await suggestSkills(loadRef.current())
          if (cancelled) return
          if (result.ok) {
            cache.current.set(key, result.skills)
            setState({ status: "ready", key, skills: result.skills, error: null })
          } else {
            if (result.error === "nothing_found") cache.current.set(key, [])
            setState({ status: "ready", key, skills: [], error: result.error })
          }
        } catch {
          if (!cancelled) setState({ status: "ready", key, skills: [], error: "assist_unavailable" })
        }
      },
      cached ? 0 : debounceMs,
    )
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [enabled, key, debounceMs, nonce])

  const refresh = useCallback(() => {
    cache.current.delete(key)
    setState((current) => ({ ...current, status: "loading", key, error: null }))
    setNonce((value) => value + 1)
  }, [key])

  const current = enabled && state.key === key ? state : IDLE
  return {
    skills: current.skills,
    loading: enabled && key !== "" && current.status !== "ready",
    error: current.error,
    refresh,
  }
}

type UseSkillSearchOptions = {
  selected: readonly string[]
  context: SkillContext
  assist: ProfileAssistState
}

export function useSkillSearch({ selected, context: rawContext, assist }: UseSkillSearchOptions) {
  const [query, setQuery] = useState("")
  const latestSelected = useRef(selected)
  const trimmed = query.replace(/\s+/g, " ").trim()
  const selectedKeys = useMemo(() => new Set(selected.map(foldText)), [selected])
  const contextKey = JSON.stringify(trimContext(rawContext))
  const context = useMemo<SkillContext>(() => JSON.parse(contextKey), [contextKey])
  const foldedSource = useMemo(() => skillContextSource(context), [context])

  useEffect(() => {
    latestSelected.current = selected
  }, [selected])

  const available = assist === "available"
  const aiQuery = trimmed.length >= AI_MIN_QUERY ? trimmed : ""

  const queryAi = useAiSuggestions(available && aiQuery !== "", aiQuery ? `${foldText(aiQuery)}|${contextKey}` : "", QUERY_DEBOUNCE_MS, () => ({
    query: aiQuery,
    ...context,
    exclude: [...latestSelected.current],
  }))

  const profileAi = useAiSuggestions(available && hasContext(context), hasContext(context) ? contextKey : "", PROFILE_DEBOUNCE_MS, () => ({
    query: "",
    ...context,
    exclude: [...latestSelected.current],
  }))

  const local = useMemo<SkillOption[]>(() => {
    const needle = foldText(trimmed)
    if (needle === "") return []
    return CATALOG.filter((skill) => foldText(skill.name).includes(needle) && !selectedKeys.has(foldText(skill.name)))
      .sort((a, b) => Number(!foldText(a.name).startsWith(needle)) - Number(!foldText(b.name).startsWith(needle)))
      .slice(0, LOCAL_RESULTS)
      .map((skill) => ({
        ...skill,
        source: "catalog",
        basis: mentionedIn(foldedSource, skill.name) ? "stated" : "related",
        reason: null,
      }))
  }, [trimmed, selectedKeys, foldedSource])

  const queryOptions = useMemo<SkillOption[]>(() => {
    const seen = new Set(local.map((skill) => foldText(skill.name)))
    const ai = queryAi.skills
      .filter((skill) => {
        const key = foldText(skill.name)
        if (selectedKeys.has(key) || seen.has(key)) return false
        seen.add(key)
        return true
      })
      .map<SkillOption>((skill) => ({ ...skill, source: "ai" }))
    return [...local, ...ai]
  }, [local, queryAi.skills, selectedKeys])

  const profileOptions = useMemo<SkillOption[]>(() => {
    const seen = new Set<string>()
    const keep = (name: string) => {
      const key = foldText(name)
      if (selectedKeys.has(key) || seen.has(key)) return false
      seen.add(key)
      return true
    }
    const ai = profileAi.skills.filter((skill) => keep(skill.name)).map<SkillOption>((skill) => ({ ...skill, source: "ai" }))
    const found = CATALOG.filter((skill) => mentionedIn(foldedSource, skill.name) && keep(skill.name))
      .slice(0, LOCAL_PROFILE_RESULTS)
      .map<SkillOption>((skill) => ({ ...skill, source: "catalog", basis: "stated", reason: null }))
    return [...ai, ...found]
  }, [profileAi.skills, foldedSource, selectedKeys])

  const canCreate = trimmed !== "" && !selectedKeys.has(foldText(trimmed)) && !queryOptions.some((skill) => foldText(skill.name) === foldText(trimmed))

  return {
    query,
    setQuery,
    trimmed,
    queryOptions,
    queryLoading: queryAi.loading,
    queryError: aiQuery !== "" ? queryAi.error : null,
    profileOptions,
    profileLoading: profileAi.loading,
    profileError: profileAi.error,
    refreshProfile: profileAi.refresh,
    hasContext: hasContext(context),
    canCreate,
  }
}
