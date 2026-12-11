import "server-only"
import { createHash } from "node:crypto"
import type { ActionClassDisclosure, ActionClassKey, ActionConnection } from "@/modules/delegation/@types"
import { ACTION_CLASS_DISCLOSURE_VERSION, ACTION_CLASS_RULES } from "@/modules/delegation/constants/delegation"

export function disclosureFor(actionClass: ActionClassKey, connection: ActionConnection): ActionClassDisclosure {
  const hash = createHash("sha256")
    .update(JSON.stringify([ACTION_CLASS_DISCLOSURE_VERSION, actionClass, connection, ACTION_CLASS_RULES]), "utf8")
    .digest("hex")
  return { version: ACTION_CLASS_DISCLOSURE_VERSION, actionClass, connection, rules: ACTION_CLASS_RULES, hash }
}
