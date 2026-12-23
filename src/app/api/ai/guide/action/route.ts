import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { ProposedActionSchema } from "@/lib/schemas/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ActionDecisionSchema = z.object({
  messageId: z.string().min(1),
  decision: z.enum(["approved", "dismissed"]),
  proposedAction: ProposedActionSchema.optional(),
});

/**
 * HITL Action Gate: AI Personal Guide can PROPOSE edits to roadmap or skills,
 * but NOTHING is mutated until the human explicitly approves here.
 */
export async function POST(request: Request) {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ActionDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Format keputusan tidak valid." }, { status: 400 });
  }

  const { messageId, decision, proposedAction } = parsed.data;

  if (session.mode === "demo") {
    return NextResponse.json({
      ok: true,
      messageId,
      action_status: decision,
      demo: true,
      appliedSummary:
        decision === "approved"
          ? "Usulan disetujui (di Mode Demo perubahan hanya disimulasikan di sesi ini)."
          : "Usulan diabaikan.",
    });
  }

  const supabase = await createSupabaseServerClient();

  // Execute the approved mutation cleanly in PostgreSQL under user RLS
  if (decision === "approved" && proposedAction) {
    if (proposedAction.type === "add_roadmap_item" && proposedAction.payload.title) {
      await supabase.from("roadmap_items").insert({
        user_id: session.userId,
        horizon: proposedAction.payload.horizon ?? "short",
        item_type: proposedAction.payload.item_type ?? "challenge",
        title: proposedAction.payload.title,
        description:
          proposedAction.payload.description ||
          "Ditambahkan berdasarkan diskusi dengan AI Personal Guide.",
        is_completed: false,
        proposed_by: "ai_guide",
        hitl_approved: true,
        sort_order: 0,
      });
    } else if (
      proposedAction.type === "update_skill_status" &&
      proposedAction.payload.skill_name &&
      proposedAction.payload.skill_status
    ) {
      await supabase.from("user_skills").upsert(
        {
          user_id: session.userId,
          skill_name: proposedAction.payload.skill_name,
          category: proposedAction.payload.category ?? "practical",
          status: proposedAction.payload.skill_status,
          source: "ai_suggested",
        },
        { onConflict: "user_id,skill_name" }
      );
    }
  }

  await supabase
    .from("guide_messages")
    .update({ action_status: decision })
    .eq("id", messageId)
    .eq("user_id", session.userId);

  return NextResponse.json({
    ok: true,
    messageId,
    action_status: decision,
    appliedSummary:
      decision === "approved"
        ? "Perubahan sudah diterapkan ke profilmu."
        : "Usulan diabaikan tanpa mengubah profilmu.",
  });
}
