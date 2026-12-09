import { fileURLToPath } from "node:url"
import { esbuildPlugin } from "@trigger.dev/build/extensions"
import { defineConfig } from "@trigger.dev/sdk"

const serverOnlyEmptyModule = fileURLToPath(
  new URL("./node_modules/server-only/empty.js", import.meta.url),
)

export default defineConfig({
  project: "proj_xzjdmbeortychintzfee",
  dirs: ["./src/trigger"],
  runtime: "node",
  logLevel: "info",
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
    extensions: [
      esbuildPlugin({
        name: "scout-server-only",
        setup(build) {
          build.onResolve({ filter: /^server-only$/ }, () => ({ path: serverOnlyEmptyModule }))
        },
      }),
    ],
  },
})
