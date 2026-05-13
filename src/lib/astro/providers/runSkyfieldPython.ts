import { spawn, type SpawnOptionsWithoutStdio } from "node:child_process";

/** Test seam: Skyfield subprocess spawn (real `child_process.spawn`). */
export function runSkyfieldPython(
  command: string,
  args: readonly string[],
  options: SpawnOptionsWithoutStdio
) {
  return spawn(command, args, options);
}
