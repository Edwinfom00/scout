import { fileURLToPath } from "node:url"
import { esbuildPlugin } from "@trigger.dev/build/extensions"
import { additionalFiles } from "@trigger.dev/build/extensions/core"
import { defineConfig } from "@trigger.dev/sdk"

const serverOnlyEmptyModule = fileURLToPath(
  new URL("./node_modules/server-only/empty.js", import.meta.url),
)

export default defineConfig({
  project: "proj_xzjdmbeortychintzfee",
  dirs: ["./src/trigger"],
  runtime: "node",
  logLevel: "info",
  legacyDevProcessCwdBehaviour: false,
  maxDuration: 900,
  retries: {
    enabledInDev: false,
    default: {
      maxAttempts: 3,
      factor: 2,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 30000,
      randomize: true,
    },
  },
  build: {
    external: ["all-the-cities"],
    extensions: [
      additionalFiles({ files: ["./src/lib/ai/actions/**/prompt.md"] }),
      esbuildPlugin({
        name: "scout-server-only",
        setup(build) {
          build.onResolve({ filter: /^server-only$/ }, () => ({ path: serverOnlyEmptyModule }))
        },
      }),
    ],
  },
})
