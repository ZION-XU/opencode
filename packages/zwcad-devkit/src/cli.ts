#!/usr/bin/env bun
import { resolve } from "node:path"
import { createLoadPlan, createPackage, createProject, detectEnvironment, formatEnvironment, launchTest } from "./index.ts"
import type { ProjectKind, ZwcadVersion } from "./types.ts"
import { json } from "./util.ts"

type Args = Record<string, string | boolean | string[]>

function parseArgs(argv: string[]) {
  const args: Args = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const item = argv[i]
    if (!item.startsWith("--")) {
      ;(args._ as string[]).push(item)
      continue
    }
    const key = item.slice(2)
    const next = argv[i + 1]
    if (!next || next.startsWith("--")) {
      args[key] = true
      continue
    }
    args[key] = next
    i++
  }
  return args
}

function textArg(args: Args, key: string, fallback?: string) {
  const value = args[key]
  return typeof value === "string" ? value : fallback
}

function requireText(args: Args, key: string) {
  const value = textArg(args, key)
  if (!value) throw new Error(`--${key} is required`)
  return value
}

function versionArg(args: Args): ZwcadVersion {
  const value = textArg(args, "version", "2026")
  if (value !== "2024" && value !== "2025" && value !== "2026") throw new Error("--version must be 2024, 2025, or 2026")
  return value
}

function kindArg(args: Args): ProjectKind {
  const value = textArg(args, "kind", "lisp")
  if (value !== "lisp" && value !== "dotnet") throw new Error("--kind must be lisp or dotnet")
  return value
}

function help() {
  return `ZWCAD DevKit MVP

Commands:
  detect [--json]
  create --kind lisp|dotnet --name <name> [--version 2026] [--out <dir>] [--command <cmd>]
  load --kind lisp|dotnet --project <dir> [--version 2026] [--command <cmd>] [--cad-exe <path>] [--json]
  launch --kind lisp|dotnet --project <dir> [--version 2026] --cad-exe <path> [--command <cmd>] [--json]
  package --project <dir> [--out <dir>] [--json]

Examples:
  bun src/cli.ts detect
  bun src/cli.ts create --kind lisp --name LayerCheck --command ZWLAYERCHECK
  bun src/cli.ts create --kind dotnet --name TitleBlockExport --command ZWTITLEEXPORT
`
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const command = (args._ as string[])[0]

  if (!command || command === "help" || args.help) {
    process.stdout.write(help())
    return
  }

  if (command === "detect") {
    const report = await detectEnvironment()
    process.stdout.write(args.json ? json(report) : formatEnvironment(report))
    return
  }

  if (command === "create") {
    const result = await createProject({
      name: requireText(args, "name"),
      kind: kindArg(args),
      version: versionArg(args),
      outDir: resolve(textArg(args, "out", "zwcad-projects")!),
      commandName: textArg(args, "command"),
      description: textArg(args, "description"),
      namespace: textArg(args, "namespace"),
    })
    process.stdout.write(json(result))
    return
  }

  if (command === "load") {
    const plan = await createLoadPlan({
      projectDir: requireText(args, "project"),
      kind: kindArg(args),
      version: versionArg(args),
      commandName: textArg(args, "command"),
      cadExe: textArg(args, "cad-exe"),
    })
    process.stdout.write(args.json ? json(plan) : plan.steps.map((step) => `- ${step}`).join("\n") + "\n")
    if (!args.json && plan.warnings.length) {
      process.stdout.write("\nWarnings:\n" + plan.warnings.map((warning) => `- ${warning}`).join("\n") + "\n")
    }
    return
  }

  if (command === "launch") {
    const result = await launchTest({
      projectDir: requireText(args, "project"),
      kind: kindArg(args),
      version: versionArg(args),
      commandName: textArg(args, "command"),
      cadExe: requireText(args, "cad-exe"),
    })
    process.stdout.write(args.json ? json(result) : prettyLaunch(result))
    return
  }

  if (command === "package") {
    const result = await createPackage(requireText(args, "project"), textArg(args, "out"))
    process.stdout.write(json(result))
    return
  }

  throw new Error(`Unknown command: ${command}`)
}

function prettyLaunch(result: Awaited<ReturnType<typeof launchTest>>) {
  const lines = [
    result.launched ? `Launched ZWCAD pid ${result.pid}` : "Launch skipped",
    ...(result.scriptFile ? [`Script: ${result.scriptFile}`] : []),
    ...result.steps.map((step) => `- ${step}`),
  ]
  if (result.warnings.length) {
    lines.push("", "Warnings:", ...result.warnings.map((warning) => `- ${warning}`))
  }
  return lines.join("\n") + "\n"
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
})
