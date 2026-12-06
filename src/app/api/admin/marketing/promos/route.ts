import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  createLocalPromo,
  deleteLocalPromo,
  isLocalDevJsonStoreEnabled,
  listLocalPromos,
  updateLocalPromo,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";

const createPromoSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[A-Z0-9_-]+$/i, "Use letters, numbers, underscores or hyphens"),
  discountType: z.enum(["PERCENT", "FIXED"]).default("PERCENT"),
  discountValue: z.number().min(1).max(2000),
  minOrderGbp: z.number().min(0).max(50000).optional().default(0),
  maxUses: z.number().int().min(1).max(100000).nullable().optional(),
  expiresAt: z.string().trim().max(25).nullable().optional(),
});

const patchPromoSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  if (isLocalDevJsonStoreEnabled()) {
    return NextResponse.json({ ok: true, promos: listLocalPromos() });
  }

  await ensureDatabaseReady();
  const promos = await prisma.promoCode.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ ok: true, promos });
}

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createPromoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid promo code fields." },
      { status: 400 }
    );
  }

  const data = {
    ...parsed.data,
    code: parsed.data.code.toUpperCase(),
  };

  if (isLocalDevJsonStoreEnabled()) {
    const promo = createLocalPromo(data);
    return NextResponse.json({ ok: true, promo }, { status: 201 });
  }

  await ensureDatabaseReady();
  try {
    const promo = await prisma.promoCode.create({
      data: {
        code: data.code,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderGbp: data.minOrderGbp,
        maxUses: data.maxUses ?? null,
        expiresAt: data.expiresAt ?? null,
      },
    });
    return NextResponse.json({ ok: true, promo }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Promo code already exists." },
      { status: 409 }
    );
  }
}

export async function PATCH(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = patchPromoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid promo update." },
      { status: 400 }
    );
  }

  if (isLocalDevJsonStoreEnabled()) {
    const promo = updateLocalPromo(parsed.data.id, {
      isActive: parsed.data.isActive,
    });
    if (!promo) {
      return NextResponse.json({ ok: false, error: "Promo not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, promo });
  }

  await ensureDatabaseReady();
  try {
    const promo = await prisma.promoCode.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.isActive !== undefined
          ? { isActive: parsed.data.isActive }
          : {}),
      },
    });
    return NextResponse.json({ ok: true, promo });
  } catch {
    return NextResponse.json({ ok: false, error: "Promo not found" }, { status: 404 });
  }
}

export async function DELETE(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ ok: false, error: "Promo id required" }, { status: 400 });
  }

  if (isLocalDevJsonStoreEnabled()) {
    const deleted = deleteLocalPromo(id);
    if (!deleted) {
      return NextResponse.json({ ok: false, error: "Promo not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  await ensureDatabaseReady();
  try {
    await prisma.promoCode.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Promo not found" }, { status: 404 });
  }
}
