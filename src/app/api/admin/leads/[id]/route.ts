import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  deleteLocalQuoteLead,
  isLocalDevJsonStoreEnabled,
  updateLocalQuoteLead,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { leadUpdateSchema } from "@/server/validation/leads";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = leadUpdateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid update payload" },
      { status: 400 }
    );
  }

  if (isLocalDevJsonStoreEnabled()) {
    const updated = updateLocalQuoteLead(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, lead: updated });
  }

  await ensureDatabaseReady();

  try {
    const updated = await prisma.quoteLead.update({
      where: { id },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.internalNotes !== undefined
          ? { internalNotes: parsed.data.internalNotes }
          : {}),
      },
    });
    return NextResponse.json({ ok: true, lead: updated });
  } catch {
    return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  if (isLocalDevJsonStoreEnabled()) {
    const deleted = deleteLocalQuoteLead(id);
    if (!deleted) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  await ensureDatabaseReady();

  try {
    await prisma.quoteLead.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
  }
}
