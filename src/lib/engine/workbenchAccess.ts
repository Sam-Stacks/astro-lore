export function isEngineWorkbenchEnabled(nodeEnv = process.env.NODE_ENV) {
  return nodeEnv !== "production";
}
