import { join, resolve } from "node:path"
import type { CreateProjectOptions, CreatedProject } from "./types.ts"
import { ensureDir, pascalCase, sanitizeName, writeText } from "./util.ts"

function commandName(options: CreateProjectOptions) {
  return (options.commandName?.trim() || pascalCase(options.name)).replace(/[^a-zA-Z0-9_-]/g, "")
}

function lispSource(options: CreateProjectOptions) {
  const cmd = commandName(options)
  const description = options.description?.trim() || `Generated ZWCAD LISP command for ${options.name}.`
  return `;;; ${description}
;;; Target: ZWCAD ${options.version}

(defun c:${cmd} (/)
  (princ "\\n${cmd} loaded. Replace this body with your CAD workflow.")
  (princ)
)

(princ "\\n${cmd}.lsp loaded. Run ${cmd} to execute.")
(princ)
`
}

function dotnetCsproj(options: CreateProjectOptions) {
  const name = sanitizeName(options.name)
  return `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net48</TargetFramework>
    <OutputType>Library</OutputType>
    <RootNamespace>${options.namespace ?? pascalCase(name)}</RootNamespace>
    <AssemblyName>${name}</AssemblyName>
    <LangVersion>latest</LangVersion>
    <Nullable>enable</Nullable>
    <AppendTargetFrameworkToOutputPath>false</AppendTargetFrameworkToOutputPath>
  </PropertyGroup>

  <ItemGroup>
    <!-- TODO: point these references at the managed assemblies from the matching ZWCAD ${options.version} SDK/install. -->
    <Reference Include="ZwDatabaseMgd">
      <HintPath>$(ZWCAD_SDK_ROOT)\\inc\\ZwDatabaseMgd.dll</HintPath>
      <Private>false</Private>
    </Reference>
    <Reference Include="ZwMgd">
      <HintPath>$(ZWCAD_SDK_ROOT)\\inc\\ZwMgd.dll</HintPath>
      <Private>false</Private>
    </Reference>
  </ItemGroup>
</Project>
`
}

function dotnetPlugin(options: CreateProjectOptions) {
  const ns = options.namespace ?? pascalCase(options.name)
  const cmd = commandName(options)
  return `using ZwSoft.ZwCAD.ApplicationServices;
using ZwSoft.ZwCAD.EditorInput;
using ZwSoft.ZwCAD.Runtime;

namespace ${ns};

public class Commands
{
    [CommandMethod("${cmd}")]
    public void Run()
    {
        Document? doc = Application.DocumentManager.MdiActiveDocument;
        Editor? editor = doc?.Editor;
        editor?.WriteMessage("\\n${cmd} loaded. Replace this body with your CAD workflow.");
    }
}
`
}

function manifest(options: CreateProjectOptions, files: string[]) {
  return JSON.stringify(
    {
      name: sanitizeName(options.name),
      version: "0.1.0",
      zwcad: {
        targetVersion: options.version,
        interface: options.kind,
        command: commandName(options),
      },
      files,
    },
    null,
    2,
  )
}

export async function createProject(options: CreateProjectOptions): Promise<CreatedProject> {
  const name = sanitizeName(options.name)
  if (!name) throw new Error("Project name is required")

  const directory = resolve(options.outDir, name)
  await ensureDir(directory)

  const files: string[] = []

  if (options.kind === "lisp") {
    const lsp = join(directory, `${name}.lsp`)
    await writeText(lsp, lispSource(options))
    files.push(lsp)
  }

  if (options.kind === "dotnet") {
    const csproj = join(directory, `${name}.csproj`)
    const plugin = join(directory, "Commands.cs")
    await writeText(csproj, dotnetCsproj(options))
    await writeText(plugin, dotnetPlugin(options))
    files.push(csproj, plugin)
  }

  const manifestFile = join(directory, "zwcad-plugin.json")
  await writeText(manifestFile, manifest(options, files.map((file) => file.replace(directory + "\\", ""))))
  files.push(manifestFile)

  return {
    name,
    kind: options.kind,
    version: options.version,
    directory,
    files,
    nextSteps:
      options.kind === "lisp"
        ? [`Run: zwcad-devkit load --kind lisp --project "${directory}" --version ${options.version}`]
        : [
            `Set ZWCAD_SDK_ROOT to the matching SDK root before building.`,
            `Run: dotnet build "${join(directory, `${name}.csproj`)}"`,
            `Run: zwcad-devkit load --kind dotnet --project "${directory}" --version ${options.version}`,
          ],
  }
}
