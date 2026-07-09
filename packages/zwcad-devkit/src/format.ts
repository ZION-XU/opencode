import type { EnvironmentReport, MatrixCell } from "./types.ts"

function pad(value: string, size: number) {
  return value.length >= size ? value : value + " ".repeat(size - value.length)
}

function readinessIcon(cell: MatrixCell) {
  if (cell.readiness === "ready") return "ready"
  if (cell.readiness === "partial") return "partial"
  return "blocked"
}

export function formatEnvironment(report: EnvironmentReport) {
  const lines: string[] = []
  lines.push(`ZWCAD DevKit environment report`)
  lines.push(`Generated: ${report.generatedAt}`)
  lines.push(`Platform: ${report.platform}`)
  lines.push("")
  lines.push("CAD installations:")
  for (const cad of report.cadInstalls) {
    lines.push(`  ${cad.version}: ${cad.status}${cad.exePath ? ` - ${cad.exePath}` : ""}`)
    for (const note of cad.notes) lines.push(`    - ${note}`)
  }
  lines.push("")
  lines.push("Toolchains:")
  for (const tool of report.toolchains) {
    lines.push(`  ${pad(tool.name, 8)} ${tool.status}${tool.version ? ` ${tool.version}` : ""}${tool.path ? ` - ${tool.path}` : ""}`)
  }
  lines.push("")
  lines.push("Matrix:")
  lines.push(`  ${pad("Version", 8)} ${pad("Interface", 10)} ${pad("Readiness", 10)} Requirements`)
  for (const cell of report.matrix) {
    lines.push(
      `  ${pad(cell.version, 8)} ${pad(cell.interface, 10)} ${pad(readinessIcon(cell), 10)} ${cell.requirements.join("; ") || "-"}`,
    )
  }
  return lines.join("\n") + "\n"
}
