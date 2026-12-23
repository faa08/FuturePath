import { NextResponse } from "next/server";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { id } = await context.params;
  if (session.mode === "demo") {
    return NextResponse.json({ ok: true, id, demo: true });
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("roadmap_items")
    .delete()
    .eq("id", id)
    .eq("user_id", session.userId);

  if (error) {
    return NextResponse.json({ error: "Gagal menghapus target." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id });
}
