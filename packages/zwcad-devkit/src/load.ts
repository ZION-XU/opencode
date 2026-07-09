import { basename, join, relative, resolve } from "node:path"
import { cp } from "node:fs/promises"
import { spawn } from "node:child_process"
import type { LaunchTestOptions, LaunchTestResult, LoadPlan, LoadPlanOptions } from "./types.ts"
import { ensureDir, exists, listDirSafe, readText, writeText } from "./util.ts"

async function findTarget(options: LoadPlanOptions) {
  const dir = resolve(options.projectDir)
  if (options.kind === "lisp") {
    const files = await listDirSafe(dir)
    const hit = files.find((item) => item.isFile() && item.name.toLowerCase().endsWith(".lsp"))
    return hit ? join(dir, hit.name) : undefined
  }

  const bin = join(dir, "bin")
  const files = await collectFiles(bin)
  return files.find((file) => file.toLowerCase().endsWith(".dll"))
}

async function collectFiles(dir: string): Promise<string[]> {
  const entries = await listDirSafe(dir)
  const out: string[] = []
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await collectFiles(path)))
    if (entry.isFile()) out.push(path)
  }
  return out
}

export async function createLoadPlan(options: LoadPlanOptions): Promise<LoadPlan> {
  const targetFile = await findTarget(options)
  const warnings: string[] = []
  const steps: string[] = []

  if (!targetFile) {
    warnings.push(options.kind === "dotnet" ? "No built DLL was found under bin/. Build the project first." : "No .lsp file was found in the project directory.")
  }

  if (!options.cadExe) {
    warnings.push("No CAD executable was provided. Use detect output to select a ZWCAD.exe path.")
  }

  if (options.cadExe) {
    steps.push(`Start CAD: "${options.cadExe}"`)
  } else {
    steps.push("Start the matching ZWCAD version manually")
  }

  if (options.kind === "lisp") {
    steps.push(targetFile ? `Load in CAD command line: (load "${targetFile.replace(/\\/g, "\\\\")}")` : "Load the generated .lsp file with APPLOAD")
  } else {
    steps.push(targetFile ? `Run NETLOAD and select: ${targetFile}` : "Run NETLOAD and select the built plugin DLL")
  }

  if (options.commandName) steps.push(`Run command: ${options.commandName}`)

  return {
    projectDir: resolve(options.projectDir),
    kind: options.kind,
    version: options.version,
    targetFile,
    cadExe: options.cadExe,
    steps,
    warnings,
  }
}

function escapeLispPath(path: string) {
  return path.replace(/\\/g, "\\\\").replace(/"/g, '\\"')
}

async function createScriptFile(options: LoadPlanOptions, targetFile: string) {
  const dir = resolve(options.projectDir)
  const scriptDir = join(dir, ".zwcad-devkit")
  await ensureDir(scriptDir)
  const scriptFile = join(scriptDir, "load-test.scr")
  const lines: string[] = []

  if (options.kind === "lisp") {
    lines.push(`(load "${escapeLispPath(targetFile)}")`)
  } else {
    lines.push("NETLOAD")
    lines.push(targetFile)
  }

  if (options.commandName) lines.push(options.commandName)
  lines.push("")

  await writeText(scriptFile, lines.join("\r\n"))
  return scriptFile
}

export async function launchTest(options: LaunchTestOptions): Promise<LaunchTestResult> {
  const plan = await createLoadPlan(options)
  const warnings = [...plan.warnings]

  if (!plan.cadExe) warnings.push("Cannot launch test because cadExe is missing.")
  if (plan.cadExe && !(await exists(plan.cadExe))) warnings.push(`Cannot launch test because CAD executable was not found: ${plan.cadExe}`)
  if (!plan.targetFile) warnings.push("Cannot launch test because no target plugin file was found.")

  if (!plan.cadExe || !(await exists(plan.cadExe)) || !plan.targetFile) {
    return {
      ...plan,
      warnings,
      launched: false,
    }
  }

  const scriptFile = await createScriptFile(options, plan.targetFile)
  const child = spawn(plan.cadExe, ["/b", scriptFile], {
    detached: true,
    stdio: "ignore",
    windowsHide: false,
  })
  child.unref()

  return {
    ...plan,
    warnings,
    scriptFile,
    launched: true,
    pid: child.pid,
  }
}

export async function createPackage(projectDir: string, outDir?: string) {
  const dir = resolve(projectDir)
  const manifestPath = join(dir, "zwcad-plugin.json")
  if (!(await exists(manifestPath))) throw new Error(`Missing ${manifestPath}`)

  const manifest = JSON.parse(await readText(manifestPath)) as { name?: string; version?: string }
  const packageDir = resolve(outDir ?? join(dir, "dist"), `${manifest.name ?? basename(dir)}-${manifest.version ?? "0.1.0"}`)
  const installScript = join(packageDir, "install.ps1")
  await writeText(join(packageDir, "zwcad-plugin.json"), JSON.stringify(manifest, null, 2) + "\n")
  const entries = await listDirSafe(dir)
  for (const entry of entries) {
    if (entry.name === "dist") continue
    const source = join(dir, entry.name)
    const target = join(packageDir, "payload", relative(dir, source))
    await cp(source, target, { recursive: true, force: true })
  }
  await writeText(
    installScript,
    `param(
  [Parameter(Mandatory = $true)]
  [string]$ZwcadSupportPath
)

$ErrorActionPreference = "Stop"
$PackageRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$Target = Join-Path $ZwcadSupportPath "${manifest.name ?? basename(dir)}"
New-Item -ItemType Directory -Force -Path $Target | Out-Null
Copy-Item -Recurse -Force -Path (Join-Path $PackageRoot "*") -Destination $Target
Write-Host "Installed to $Target"
`,
  )

  return {
    packageDir,
    files: [join(packageDir, "zwcad-plugin.json"), installScript],
    nextSteps: [
      `Review payload files under ${join(packageDir, "payload")}`,
      `Run install.ps1 with the target ZWCAD support/plugin path`,
    ],
  }
}
