import { NextResponse } from "next/server";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { trackEventSchema } from "@/server/validation/leads";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = trackEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const isLocalPreviewNoMysql =
      process.env.NODE_ENV !== "production" &&
      !process.env.DATABASE_URL?.trim().startsWith("mysql://");

    if (isLocalPreviewNoMysql) {
      return NextResponse.json({ ok: true, mode: "local_dev_noop" });
    }

    await ensureDatabaseReady();

    const { eventName, pagePath, gclid, utmCampaign, metadata } = parsed.data;

    await prisma.marketingEvent.create({
      data: {
        eventName,
        pagePath,
        gclid,
        utmCampaign,
        metadataJson: metadata ? JSON.stringify(metadata) : undefined,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
