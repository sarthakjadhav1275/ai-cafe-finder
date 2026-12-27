import { NextRequest, NextResponse } from "next/server";
import { DeleteAccountSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logEvent } from "@/lib/logger";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = DeleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Type "DELETE" to confirm account deletion.' },
      { status: 400 }
    );
  }

  try {
    await db.user.delete({ where: { id: user.id } });
    logEvent("info", "account.delete", { userId: user.id });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    logEvent("error", "account.delete.error", { userId: user.id, err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to delete account.") },
      { status: 500 }
    );
  }
}
