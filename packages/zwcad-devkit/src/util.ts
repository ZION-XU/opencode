import { access, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises"
import { constants } from "node:fs"
import { dirname, join } from "node:path"
import { execFile } from "node:child_process"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)

export async function exists(path: string) {
  try {
    await access(path, constants.F_OK)
    return true
  } catch {
    return false
  }
}

export async function ensureDir(path: string) {
  await mkdir(path, { recursive: true })
}

export async function writeText(path: string, content: string) {
  await ensureDir(dirname(path))
  await writeFile(path, content, "utf8")
}

export async function readText(path: string) {
  return readFile(path, "utf8")
}

export async function listDirSafe(path: string) {
  try {
    return await readdir(path, { withFileTypes: true })
  } catch {
    return []
  }
}

export async function isDirectory(path: string) {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}

export async function commandOutput(command: string, args: string[] = []) {
  try {
    const result = await execFileAsync(command, args, { windowsHide: true, timeout: 8000 })
    return {
      ok: true,
      stdout: String(result.stdout ?? ""),
      stderr: String(result.stderr ?? ""),
    }
  } catch (error) {
    return {
      ok: false,
      stdout: "",
      stderr: error instanceof Error ? error.message : String(error),
    }
  }
}

export function sanitizeName(value: string) {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9_.-]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function pascalCase(value: string) {
  const words = value
    .replace(/[_\-.]+/g, " ")
    .split(/\s+/)
    .map((word) => word.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean)
  const out = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join("")
  return out || "ZwcadPlugin"
}

export function json(data: unknown) {
  return JSON.stringify(data, null, 2) + "\n"
}

export function repoRelative(...parts: string[]) {
  return join(...parts)
}
