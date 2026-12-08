"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import type { ProfileAssistError, ProfileAssistState } from "@/modules/onboarding/@types"
import { suggestSkills } from "@/modules/onboarding/server/actions"
import { SKILL_SUGGESTION_LIMITS, SKILL_SUGGESTIONS } from "@/modules/professional-profile/constants/profile"

const AI_DEBOUNCE_MS = 450
const AI_MIN_QUERY = 2
const LOCAL_RESULTS = 6

function fold(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").trim().toLocaleLowerCase()
}

type AiState = { status: "idle" | "loading" | "ready"; skills: readonly string[]; error: ProfileAssistError | null }

const IDLE: AiState = { status: "idle", skills: [], error: null }

type UseSkillSearchOptions = {
  open: boolean
  selected: readonly string[]
  roles: readonly string[]
  assist: ProfileAssistState
}

export function useSkillSearch({ open, selected, roles, assist }: UseSkillSearchOptions) {
  const [query, setQuery] = useState("")
  const [ai, setAi] = useState<AiState>(IDLE)
  const cache = useRef(new Map<string, readonly string[]>())
  const latestSelected = useRef(selected)
  const trimmed = query.replace(/\s+/g, " ").trim()
  const selectedKeys = useMemo(() => new Set(selected.map(fold)), [selected])
  const roleContext = useMemo(
    () => roles.map((role) => role.trim()).filter(Boolean).slice(0, SKILL_SUGGESTION_LIMITS.contextRoles),
    [roles],
  )
  const roleKey = roleContext.join("|")

  const local = useMemo(() => {
    const needle = fold(trimmed)
    if (needle === "") return []
    return SKILL_SUGGESTIONS.filter((skill) => fold(skill).includes(needle) && !selectedKeys.has(fold(skill)))
      .sort((a, b) => Number(!fold(a).startsWith(needle)) - Number(!fold(b).startsWith(needle)))
      .slice(0, LOCAL_RESULTS)
  }, [trimmed, selectedKeys])

  useEffect(() => {
    latestSelected.current = selected
  }, [selected])

  const aiQuery = trimmed.length >= AI_MIN_QUERY ? trimmed : ""
  const cacheKey = aiQuery ? `query:${fold(aiQuery)}` : roleKey ? `roles:${fold(roleKey)}` : ""
  const enabled = open && assist === "available" && cacheKey !== ""

  useEffect(() => {
    if (!enabled) return
    const cached = cache.current.get(cacheKey)
    let cancelled = false
    const timer = setTimeout(
      async () => {
        if (cached) {
          setAi({ status: "ready", skills: cached, error: null })
          return
        }
        setAi((state) => ({ ...state, status: "loading", error: null }))
        try {
          const result = await suggestSkills({
            query: aiQuery,
            roles: aiQuery ? [] : roleKey.split("|"),
            exclude: [...latestSelected.current],
          })
          if (cancelled) return
          if (result.ok) {
            cache.current.set(cacheKey, result.skills)
            setAi({ status: "ready", skills: result.skills, error: null })
          } else {
            setAi({ status: "ready", skills: [], error: result.error })
          }
        } catch {
          if (!cancelled) setAi({ status: "ready", skills: [], error: "assist_unavailable" })
        }
      },
      cached ? 0 : AI_DEBOUNCE_MS,
    )
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [enabled, cacheKey, aiQuery, roleKey])

  const localKeys = new Set(local.map(fold))
  const aiSkills = enabled
    ? ai.skills.filter((skill) => !selectedKeys.has(fold(skill)) && !localKeys.has(fold(skill)))
    : []
  const canCreate =
    trimmed !== "" &&
    !selectedKeys.has(fold(trimmed)) &&
    ![...local, ...aiSkills].some((skill) => fold(skill) === fold(trimmed))

  return {
    query,
    setQuery,
    trimmed,
    local,
    aiSkills,
    aiLoading: enabled && ai.status === "loading",
    aiError: enabled ? ai.error : null,
    aiFromRoles: enabled && aiQuery === "",
    canCreate,
    isSelected: (name: string) => selectedKeys.has(fold(name)),
  }
}
