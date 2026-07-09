import { createSignal, For, Show } from "solid-js"

type Version = "2024" | "2025" | "2026"
type Kind = "lisp" | "dotnet"

type DetectReport = {
  cadInstalls?: Array<{ version: Version; status: string; exePath?: string; notes?: string[] }>
  matrix?: Array<{ version: Version; interface: string; readiness: string; requirements: string[] }>
}

function pretty(value: unknown) {
  return JSON.stringify(value, null, 2)
}

export default function ZwcadPage() {
  const [version, setVersion] = createSignal<Version>("2026")
  const [kind, setKind] = createSignal<Kind>("lisp")
  const [name, setName] = createSignal("LayerCheck")
  const [commandName, setCommandName] = createSignal("ZWLAYERCHECK")
  const [outDir, setOutDir] = createSignal("G:\\0ai\\20260618-opencodeplus\\zwdev-code-git\\zwcad-projects")
  const [projectDir, setProjectDir] = createSignal("")
  const [cadExe, setCadExe] = createSignal("")
  const [busy, setBusy] = createSignal<string | undefined>()
  const [report, setReport] = createSignal<DetectReport | undefined>()
  const [result, setResult] = createSignal("")
  const [error, setError] = createSignal("")

  async function run<T>(label: string, task: () => Promise<T>) {
    setBusy(label)
    setError("")
    try {
      const next = await task()
      setResult(pretty(next))
      return next
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(undefined)
    }
  }

  async function detect() {
    const next = (await run("detect", () => window.api!.zwcad!.detect())) as DetectReport | undefined
    if (!next) return
    setReport(next)
    const cad = next.cadInstalls?.find((item) => item.version === version() && item.status === "ok")
    if (cad?.exePath) setCadExe(cad.exePath)
  }

  async function chooseOutDir() {
    const picked = await window.api?.openDirectoryPicker?.({ title: "Choose ZWCAD plugin output folder" })
    if (typeof picked === "string") setOutDir(picked)
  }

  async function createProject() {
    const created = (await run("create", () =>
      window.api!.zwcad!.createProject({
        name: name(),
        kind: kind(),
        version: version(),
        outDir: outDir(),
        commandName: commandName(),
      }),
    )) as { directory?: string } | undefined
    if (created?.directory) setProjectDir(created.directory)
  }

  async function createLoadPlan() {
    await run("load", () =>
      window.api!.zwcad!.createLoadPlan({
        projectDir: projectDir(),
        kind: kind(),
        version: version(),
        commandName: commandName(),
        cadExe: cadExe(),
      }),
    )
  }

  async function launchTest() {
    await run("launch", () =>
      window.api!.zwcad!.launchTest({
        projectDir: projectDir(),
        kind: kind(),
        version: version(),
        commandName: commandName(),
        cadExe: cadExe(),
      }),
    )
  }

  async function createPackage() {
    await run("package", () => window.api!.zwcad!.createPackage(projectDir()))
  }

  async function openProject() {
    const dir = projectDir()
    if (!dir) return
    await window.api?.openPath?.(dir)
  }

  return (
    <div class="min-h-dvh bg-background-base text-text-base">
      <div class="mx-auto flex w-full max-w-6xl flex-col gap-5 px-6 py-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-xl font-semibold text-text-strong">ZWCAD DevKit</h1>
            <p class="text-sm text-text-weak">Create, load, test, and package ZWCAD plugins from one desktop flow.</p>
          </div>
          <a href="/" class="rounded-md px-3 py-2 text-sm text-text-weak hover:bg-surface-raised-base-hover">
            Back
          </a>
        </div>

        <div class="grid gap-4 lg:grid-cols-[360px_1fr]">
          <section class="flex flex-col gap-3 rounded-lg border border-border-base bg-surface-base p-4">
            <h2 class="text-sm font-semibold text-text-strong">Project</h2>
            <label class="flex flex-col gap-1 text-xs text-text-weak">
              ZWCAD Version
              <select
                class="rounded-md border border-border-base bg-background-base px-3 py-2 text-sm text-text-base"
                value={version()}
                onInput={(event) => setVersion(event.currentTarget.value as Version)}
              >
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>
            </label>
            <label class="flex flex-col gap-1 text-xs text-text-weak">
              Interface
              <select
                class="rounded-md border border-border-base bg-background-base px-3 py-2 text-sm text-text-base"
                value={kind()}
                onInput={(event) => setKind(event.currentTarget.value as Kind)}
              >
                <option value="lisp">LISP</option>
                <option value="dotnet">.NET C#</option>
              </select>
            </label>
            <label class="flex flex-col gap-1 text-xs text-text-weak">
              Project Name
              <input
                class="rounded-md border border-border-base bg-background-base px-3 py-2 text-sm text-text-base"
                value={name()}
                onInput={(event) => setName(event.currentTarget.value)}
              />
            </label>
            <label class="flex flex-col gap-1 text-xs text-text-weak">
              CAD Command
              <input
                class="rounded-md border border-border-base bg-background-base px-3 py-2 text-sm text-text-base"
                value={commandName()}
                onInput={(event) => setCommandName(event.currentTarget.value)}
              />
            </label>
            <label class="flex flex-col gap-1 text-xs text-text-weak">
              Output Folder
              <div class="flex gap-2">
                <input
                  class="min-w-0 flex-1 rounded-md border border-border-base bg-background-base px-3 py-2 text-sm text-text-base"
                  value={outDir()}
                  onInput={(event) => setOutDir(event.currentTarget.value)}
                />
                <button class="rounded-md border border-border-base px-3 py-2 text-sm" onClick={chooseOutDir}>
                  Browse
                </button>
              </div>
            </label>
            <label class="flex flex-col gap-1 text-xs text-text-weak">
              Project Folder
              <input
                class="rounded-md border border-border-base bg-background-base px-3 py-2 text-sm text-text-base"
                value={projectDir()}
                onInput={(event) => setProjectDir(event.currentTarget.value)}
              />
            </label>
            <label class="flex flex-col gap-1 text-xs text-text-weak">
              ZWCAD.exe
              <input
                class="rounded-md border border-border-base bg-background-base px-3 py-2 text-sm text-text-base"
                value={cadExe()}
                onInput={(event) => setCadExe(event.currentTarget.value)}
              />
            </label>
          </section>

          <section class="flex flex-col gap-4">
            <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
              <button class="rounded-md bg-text-interactive-base px-3 py-2 text-sm text-white" disabled={!!busy()} onClick={detect}>
                Detect
              </button>
              <button class="rounded-md bg-text-interactive-base px-3 py-2 text-sm text-white" disabled={!!busy()} onClick={createProject}>
                Create
              </button>
              <button class="rounded-md bg-text-interactive-base px-3 py-2 text-sm text-white" disabled={!!busy() || !projectDir()} onClick={createLoadPlan}>
                Load Plan
              </button>
              <button class="rounded-md bg-text-interactive-base px-3 py-2 text-sm text-white" disabled={!!busy() || !projectDir() || !cadExe()} onClick={launchTest}>
                Launch Test
              </button>
              <button class="rounded-md bg-text-interactive-base px-3 py-2 text-sm text-white" disabled={!!busy() || !projectDir()} onClick={createPackage}>
                Package
              </button>
              <button class="rounded-md border border-border-base px-3 py-2 text-sm" disabled={!projectDir()} onClick={openProject}>
                Open Folder
              </button>
            </div>

            <Show when={busy()}>
              <div class="rounded-md border border-border-base bg-surface-base px-3 py-2 text-sm text-text-weak">
                Running {busy()}...
              </div>
            </Show>
            <Show when={error()}>
              <div class="rounded-md border border-critical-base bg-surface-base px-3 py-2 text-sm text-text-danger-base">
                {error()}
              </div>
            </Show>

            <Show when={report()}>
              {(current) => (
                <div class="rounded-lg border border-border-base bg-surface-base p-4">
                  <h2 class="mb-3 text-sm font-semibold text-text-strong">Environment Matrix</h2>
                  <div class="grid gap-2 md:grid-cols-3">
                    <For each={current().cadInstalls ?? []}>
                      {(cad) => (
                        <div class="rounded-md border border-border-base p-3">
                          <div class="font-medium text-text-strong">ZWCAD {cad.version}</div>
                          <div class="text-sm text-text-weak">{cad.status}</div>
                          <Show when={cad.exePath}>
                            <div class="mt-2 break-all text-xs text-text-weak">{cad.exePath}</div>
                          </Show>
                        </div>
                      )}
                    </For>
                  </div>
                </div>
              )}
            </Show>

            <div class="rounded-lg border border-border-base bg-surface-base p-4">
              <h2 class="mb-3 text-sm font-semibold text-text-strong">Output</h2>
              <pre class="max-h-[460px] overflow-auto whitespace-pre-wrap rounded-md bg-background-base p-3 text-xs text-text-base">
                {result() || "Click Detect to start."}
              </pre>
            </div>

            <div class="rounded-lg border border-border-base bg-surface-base p-4 text-sm text-text-weak">
              <div class="mb-2 font-semibold text-text-strong">Example Flow</div>
              <ol class="list-decimal space-y-1 pl-5">
                <li>Click Detect and confirm ZWCAD 2026 is ready.</li>
                <li>Keep LISP, LayerCheck, and ZWLAYERCHECK, then click Create.</li>
                <li>Click Load Plan and copy the load command into ZWCAD.</li>
                <li>Run ZWLAYERCHECK inside ZWCAD.</li>
                <li>Click Package after the plugin works.</li>
              </ol>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
