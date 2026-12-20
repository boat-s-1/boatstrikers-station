import { isAdminAuthenticated } from "../../../admin/sync/_lib/adminAuth";
import { loadPrivateProgram } from "../../../../scripts/cloud-sync-offline/site-private-program-gate.mjs";
import { loadSyntheticProgram } from "../../../../scripts/cloud-sync-offline/brdb-synthetic-program.mjs";
import { privatePreviewHeaders } from "../../../../scripts/cloud-sync-offline/program-preview-html.mjs";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const program = await loadPrivateProgram({
    enabled: process.env.BS_ADMIN_PROGRAM_PREVIEW_ENABLED === "true",
    authenticate: isAdminAuthenticated,
    load: loadSyntheticProgram,
  });
  if (!program.allowed) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return Response.json(program.data, { headers: privatePreviewHeaders });
}
