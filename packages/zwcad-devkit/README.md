# ZWCAD DevKit MVP

This package is the first local prototype for a ZWCAD-focused OpenCode desktop product.

The MVP keeps CAD-specific logic outside the OpenCode desktop shell first:

- detect installed ZWCAD 2024/2025/2026 versions
- detect the local ZWCAD SDK root and basic toolchains
- generate LISP and .NET plugin projects
- prepare load/test steps for ZWCAD
- create a simple plugin package skeleton

## Commands

```powershell
bun src/cli.ts detect
bun src/cli.ts detect --json
bun src/cli.ts create --kind lisp --name LayerCheck --command ZWLAYERCHECK
bun src/cli.ts create --kind dotnet --name TitleBlockExport --command ZWTITLEEXPORT
bun src/cli.ts load --kind lisp --project .\zwcad-projects\LayerCheck --command ZWLAYERCHECK
bun src/cli.ts launch --kind lisp --project .\zwcad-projects\LayerCheck --command ZWLAYERCHECK --cad-exe "C:\Program Files\ZWSOFT\ZWCAD 2026\ZWCAD.exe"
bun src/cli.ts package --project .\zwcad-projects\LayerCheck
```

## Environment Variables

- `ZWCAD_SDK_ROOT`: fallback SDK root for all versions
- `ZWCAD_2024_SDK`: SDK root for ZWCAD 2024
- `ZWCAD_2025_SDK`: SDK root for ZWCAD 2025
- `ZWCAD_2026_SDK`: SDK root for ZWCAD 2026

For this workspace, the detector also checks:

```text
G:\0ai\20260618-opencodeplus\ZWCAD_2026_ZRXSDK_20250905
```

## Local Documentation Inputs

The first LISP knowledge source is available at:

```text
G:\0ai\20260618-opencodeplus\ZWCAD_LISP_Guide_chs_2026\ZWCAD_LISP_Guide_chs_2026.chm
```

The next iteration should extract or index this CHM file and use it to improve LISP code generation prompts, examples, and API lookup.

## Desktop Integration Plan

The OpenCode desktop app can call this package through Electron IPC:

1. `zwcad.detectEnvironment()` for an environment panel.
2. `zwcad.createProject()` behind a "New ZWCAD Plugin" button.
3. `zwcad.createLoadPlan()` behind a "Load to ZWCAD" button.
4. `zwcad.launchTest()` behind a "Launch Test" button.
5. `zwcad.createPackage()` behind a "Package Plugin" button.

The current MVP can launch ZWCAD with a generated `.scr` file. The next iteration should capture command-line output and return logs to the AI loop.
