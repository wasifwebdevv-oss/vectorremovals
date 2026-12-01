import { NextResponse } from "next/server";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { trackEventSchema } from "@/server/validation/leads";

export async function POST(request: Request) {
  try {
    await ensureDatabaseReady();

    const body = await request.json();
    const parsed = trackEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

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
