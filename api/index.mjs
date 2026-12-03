// Vercel Serverless entrypoint: delegates all routes (static UI, Open Agentic Web files,
// /api/scan, /api/score-page, /api/pack, /api/zip, /byok/*) to MythAgentic's Node handler.

import { handleRequest } from "../server/server.mjs";

export default function handler(req, res) {
  return handleRequest(req, res);
}
