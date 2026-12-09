import "server-only"
import { NextSSRPlugin } from "@uploadthing/react/next-ssr-plugin"
import { connection } from "next/server"
import { extractRouterConfig, type FileRouter } from "uploadthing/server"

export async function UploadRouterConfig({ router }: { router: FileRouter }) {
  await connection()
  return <NextSSRPlugin routerConfig={extractRouterConfig(router)} />
}
