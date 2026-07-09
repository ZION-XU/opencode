import { basename, join } from "node:path"
import { homedir, platform } from "node:os"
import type { CadInstall, DevInterface, EnvironmentReport, MatrixCell, SdkInstall, Toolchain, ZwcadVersion } from "./types.ts"
import { commandOutput, exists, listDirSafe } from "./util.ts"

const versions: ZwcadVersion[] = ["2024", "2025", "2026"]
const interfaces: DevInterface[] = ["lisp", "vba", "dotnet", "zrx", "com"]

const defaultSdkRoots = [
  join(process.cwd(), "..", "ZWCAD_2026_ZRXSDK_20250905"),
  join(process.cwd(), "ZWCAD_2026_ZRXSDK_20250905"),
  "G:\\0ai\\20260618-opencodeplus\\ZWCAD_2026_ZRXSDK_20250905",
]

function programFilesRoots() {
  return [
    process.env.ProgramFiles,
    process.env["ProgramFiles(x86)"],
    "C:\\Program Files",
    "C:\\Program Files (x86)",
  ].filter((item): item is string => Boolean(item))
}

async function detectFromRegistry(version: ZwcadVersion): Promise<CadInstall | undefined> {
  if (platform() !== "win32") return

  const patterns = [`ZWCAD ${version}`, `ZWCAD${version}`, `中望CAD ${version}`]
  const roots = [
    "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
    "HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
    "HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
  ]

  for (const root of roots) {
    const query = await commandOutput("reg.exe", ["query", root, "/s"])
    if (!query.ok) continue
    const blocks = query.stdout.split(/\r?\n\r?\n/)
    for (const block of blocks) {
      if (!patterns.some((pattern) => block.toLowerCase().includes(pattern.toLowerCase()))) continue
      const location = block.match(/InstallLocation\s+REG_\w+\s+(.+)/i)?.[1]?.trim()
      const display = block.match(/DisplayName\s+REG_\w+\s+(.+)/i)?.[1]?.trim()
      const exePath = location ? await findCadExe(location) : undefined
      return {
        version,
        status: "ok",
        installPath: location,
        exePath,
        source: "registry",
        notes: [display ? `Detected ${display}` : "Detected from Windows registry"],
      }
    }
  }
}

async function findCadExe(root: string) {
  const candidates = [
    join(root, "ZWCAD.exe"),
    join(root, "zwcad.exe"),
    join(root, "Application", "ZWCAD.exe"),
  ]
  for (const candidate of candidates) {
    if (await exists(candidate)) return candidate
  }
}

async function detectFromFilesystem(version: ZwcadVersion): Promise<CadInstall | undefined> {
  const candidateDirs: string[] = []
  for (const root of programFilesRoots()) {
    candidateDirs.push(
      join(root, "ZWSOFT", `ZWCAD ${version}`),
      join(root, `ZWCAD ${version}`),
      join(root, "ZWSOFT", `ZWCAD${version}`),
    )
  }

  for (const dir of candidateDirs) {
    const exePath = await findCadExe(dir)
    if (!exePath) continue
    return {
      version,
      status: "ok",
      installPath: dir,
      exePath,
      source: "filesystem",
      notes: ["Detected from common installation directories"],
    }
  }
}

async function detectCadInstalls(): Promise<CadInstall[]> {
  const installs: CadInstall[] = []
  for (const version of versions) {
    const detected = (await detectFromRegistry(version)) ?? (await detectFromFilesystem(version))
    installs.push(
      detected ?? {
        version,
        status: "missing",
        notes: ["ZWCAD installation was not found in registry or common directories"],
      },
    )
  }
  return installs
}

async function sdkRootFor(version: ZwcadVersion) {
  const envName = `ZWCAD_${version}_SDK`
  const roots = [process.env[envName], process.env.ZWCAD_SDK_ROOT, ...defaultSdkRoots].filter((item): item is string =>
    Boolean(item),
  )
  for (const root of roots) {
    if (!(await exists(root))) continue
    const rootName = basename(root).toLowerCase()
    const hasVersionSignal =
      rootName.includes(`zwcad_${version}`) ||
      rootName.includes(`zwcad ${version}`) ||
      rootName.includes(`zwcad${version}`) ||
      rootName === version
    const hasInc = await exists(join(root, "inc"))
    const hasLib = await exists(join(root, "lib-x64"))
    if (hasVersionSignal && hasInc && hasLib) return root
  }
}

async function detectSdks(): Promise<SdkInstall[]> {
  const sdks: SdkInstall[] = []
  for (const version of versions) {
    const root = await sdkRootFor(version)
    for (const item of interfaces) {
      if (item === "zrx" || item === "dotnet") {
        sdks.push({
          version,
          interface: item,
          status: root ? "ok" : "missing",
          path: root,
          notes: root
            ? [`Detected SDK root for ${version}`, item === "dotnet" ? "ZRX SDK includes .NET samples and wizard templates" : "ZRX C++ headers and x64 libraries are present"]
            : [`Set ZWCAD_${version}_SDK or ZWCAD_SDK_ROOT to the SDK directory`],
        })
        continue
      }

      sdks.push({
        version,
        interface: item,
        status: "unknown",
        notes: ["No standalone SDK package is required by this MVP; runtime support depends on the installed CAD version"],
      })
    }
  }
  return sdks
}

async function detectToolchains(): Promise<Toolchain[]> {
  const dotnet = await commandOutput("dotnet", ["--version"])
  const msbuild = await commandOutput("where.exe", ["msbuild"])
  const vswherePath = join(
    process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)",
    "Microsoft Visual Studio",
    "Installer",
    "vswhere.exe",
  )
  const vswhereExists = await exists(vswherePath)
  const cl = await commandOutput("where.exe", ["cl"])

  return [
    {
      name: "dotnet",
      status: dotnet.ok ? "ok" : "missing",
      version: dotnet.ok ? dotnet.stdout.trim().split(/\r?\n/)[0] : undefined,
      notes: dotnet.ok ? ["Required for .NET plugin build"] : ["Install .NET SDK for .NET plugin projects"],
    },
    {
      name: "msbuild",
      status: msbuild.ok ? "ok" : "missing",
      path: msbuild.ok ? msbuild.stdout.trim().split(/\r?\n/)[0] : undefined,
      notes: msbuild.ok ? ["Can build Visual Studio projects"] : ["Install Visual Studio Build Tools for .NET Framework or ZRX projects"],
    },
    {
      name: "vswhere",
      status: vswhereExists ? "ok" : "missing",
      path: vswhereExists ? vswherePath : undefined,
      notes: vswhereExists ? ["Can locate Visual Studio installations"] : ["Optional but useful for C++ toolchain discovery"],
    },
    {
      name: "cl",
      status: cl.ok ? "ok" : "missing",
      path: cl.ok ? cl.stdout.trim().split(/\r?\n/)[0] : undefined,
      notes: cl.ok ? ["C++ compiler is on PATH"] : ["ZRX C++ builds need the MSVC compiler environment"],
    },
  ]
}

function buildMatrix(cads: CadInstall[], sdks: SdkInstall[], tools: Toolchain[]): MatrixCell[] {
  const cells: MatrixCell[] = []
  for (const version of versions) {
    const cad = cads.find((item) => item.version === version)
    for (const item of interfaces) {
      const sdk = sdks.find((entry) => entry.version === version && entry.interface === item)
      const requirements: string[] = []
      const notes: string[] = []
      let readiness: MatrixCell["readiness"] = cad?.status === "ok" ? "partial" : "blocked"

      if (cad?.status !== "ok") requirements.push(`Install ZWCAD ${version}`)

      if (item === "lisp") {
        if (cad?.status === "ok") readiness = "ready"
        notes.push("Load with APPLOAD or startup suite")
      }

      if (item === "dotnet") {
        if (sdk?.status !== "ok") requirements.push(`Install ZWCAD ${version} SDK`)
        if (tools.find((tool) => tool.name === "dotnet")?.status !== "ok") requirements.push("Install .NET SDK")
        readiness = requirements.length === 0 ? "ready" : cad?.status === "ok" ? "partial" : "blocked"
        notes.push("Load with NETLOAD after build")
      }

      if (item === "zrx") {
        if (sdk?.status !== "ok") requirements.push(`Install ZWCAD ${version} ZRX SDK`)
        if (tools.find((tool) => tool.name === "cl")?.status !== "ok") requirements.push("Open a Visual Studio Developer Command Prompt or install MSVC")
        readiness = requirements.length === 0 ? "ready" : cad?.status === "ok" ? "partial" : "blocked"
        notes.push("C++ support is planned after the LISP/.NET MVP")
      }

      if (item === "com" || item === "vba") {
        readiness = cad?.status === "ok" ? "partial" : "blocked"
        notes.push("Runtime automation support is planned after the LISP/.NET MVP")
      }

      cells.push({ version, interface: item, readiness, requirements, notes })
    }
  }
  return cells
}

export async function detectEnvironment(): Promise<EnvironmentReport> {
  const [cadInstalls, sdkInstalls, toolchains] = await Promise.all([
    detectCadInstalls(),
    detectSdks(),
    detectToolchains(),
  ])

  return {
    generatedAt: new Date().toISOString(),
    platform: platform(),
    cwd: process.cwd(),
    cadInstalls,
    sdkInstalls,
    toolchains,
    matrix: buildMatrix(cadInstalls, sdkInstalls, toolchains),
  }
}

export async function discoverSdkSamples(root: string) {
  const samples = await listDirSafe(join(root, "samples"))
  return samples.filter((item) => item.isDirectory()).map((item) => item.name)
}
