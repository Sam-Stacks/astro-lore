import { runEngineEvalSamples } from "../src/lib/engine/eval/runEvalSamples";

const run = runEngineEvalSamples();

console.log(run.output);
process.exitCode = run.exitCode;
