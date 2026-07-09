export type ZwcadVersion = "2024" | "2025" | "2026"

export type DevInterface = "lisp" | "vba" | "dotnet" | "zrx" | "com"

export type Status = "ok" | "missing" | "unknown" | "warning"

export type CadInstall = {
  version: ZwcadVersion
  status: Status
  installPath?: string
  exePath?: string
  source?: "registry" | "filesystem" | "process"
  notes: string[]
}

export type SdkInstall = {
  version: ZwcadVersion
  interface: DevInterface
  status: Status
  path?: string
  notes: string[]
}

export type Toolchain = {
  name: "dotnet" | "msbuild" | "vswhere" | "cl"
  status: Status
  path?: string
  version?: string
  notes: string[]
}

export type MatrixCell = {
  version: ZwcadVersion
  interface: DevInterface
  readiness: "ready" | "partial" | "blocked"
  requirements: string[]
  notes: string[]
}

export type EnvironmentReport = {
  generatedAt: string
  platform: NodeJS.Platform
  cwd: string
  cadInstalls: CadInstall[]
  sdkInstalls: SdkInstall[]
  toolchains: Toolchain[]
  matrix: MatrixCell[]
}

export type ProjectKind = "lisp" | "dotnet"

export type CreateProjectOptions = {
  name: string
  kind: ProjectKind
  version: ZwcadVersion
  outDir: string
  commandName?: string
  description?: string
  namespace?: string
}

export type CreatedProject = {
  name: string
  kind: ProjectKind
  version: ZwcadVersion
  directory: string
  files: string[]
  nextSteps: string[]
}

export type LoadPlanOptions = {
  projectDir: string
  kind: ProjectKind
  version: ZwcadVersion
  commandName?: string
  cadExe?: string
}

export type LoadPlan = {
  projectDir: string
  kind: ProjectKind
  version: ZwcadVersion
  targetFile?: string
  cadExe?: string
  steps: string[]
  warnings: string[]
}

export type LaunchTestOptions = LoadPlanOptions

export type LaunchTestResult = LoadPlan & {
  scriptFile?: string
  launched: boolean
  pid?: number
}
