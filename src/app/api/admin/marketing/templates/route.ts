import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  deleteLocalTemplate,
  isLocalDevJsonStoreEnabled,
  updateLocalTemplate,
  upsertLocalTemplate,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { ensureDefaultTemplates } from "@/server/services/marketingEmail";

const createTemplateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/i, "Slug may only contain letters, numbers, and hyphens"),
  name: z.string().trim().min(2).max(120),
  category: z.enum(["LIFECYCLE", "SALES", "PROMO", "REVIEW"]).default("LIFECYCLE"),
  subject: z.string().trim().min(2).max(200),
  bodyText: z.string().trim().min(5).max(8000),
  isActive: z.boolean().optional().default(true),
});

const updateTemplateSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  category: z.enum(["LIFECYCLE", "SALES", "PROMO", "REVIEW"]).optional(),
  subject: z.string().trim().min(2).max(200).optional(),
  bodyText: z.string().trim().min(5).max(8000).optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const templates = await ensureDefaultTemplates();
  return NextResponse.json({ ok: true, templates });
}

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid template fields." },
      { status: 400 }
    );
  }

  const data = {
    ...parsed.data,
    slug: parsed.data.slug.toLowerCase(),
  };

  if (isLocalDevJsonStoreEnabled()) {
    const template = upsertLocalTemplate(data);
    return NextResponse.json({ ok: true, template }, { status: 201 });
  }

  await ensureDatabaseReady();
  const template = await prisma.emailTemplate.upsert({
    where: { slug: data.slug },
    update: {
      name: data.name,
      category: data.category,
      subject: data.subject,
      bodyText: data.bodyText,
      isActive: data.isActive,
    },
    create: data,
  });

  return NextResponse.json({ ok: true, template }, { status: 201 });
}

export async function PATCH(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = updateTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid template update payload." },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;

  if (isLocalDevJsonStoreEnabled()) {
    const template = updateLocalTemplate(id, updates);
    if (!template) {
      return NextResponse.json({ ok: false, error: "Template not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, template });
  }

  await ensureDatabaseReady();
  try {
    const template = await prisma.emailTemplate.update({
      where: { id },
      data: updates,
    });
    return NextResponse.json({ ok: true, template });
  } catch {
    return NextResponse.json({ ok: false, error: "Template not found" }, { status: 404 });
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
    return NextResponse.json({ ok: false, error: "Template id required" }, { status: 400 });
  }

  if (isLocalDevJsonStoreEnabled()) {
    const deleted = deleteLocalTemplate(id);
    if (!deleted) {
      return NextResponse.json({ ok: false, error: "Template not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  await ensureDatabaseReady();
  try {
    await prisma.emailTemplate.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Template not found" }, { status: 404 });
  }
}
