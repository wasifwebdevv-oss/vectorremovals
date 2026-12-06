import { NextResponse } from "next/server";
import {
  createLocalCallbackLead,
  isLocalDevJsonStoreEnabled,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { notifyNewContactLead } from "@/server/integrations/notifications";
import { contactSubmissionSchema } from "@/server/validation/leads";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  try {
    const parsed = contactSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: "Please check your contact details and try again.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const attr = data.attribution ?? {};
    const callbackPayload = {
      name: data.name,
      phone: data.phone,
      email: data.email,
      topic: data.topic,
      message: data.message,
      gclid: attr.gclid,
      gbraid: attr.gbraid,
      wbraid: attr.wbraid,
      utmSource: attr.utmSource,
      utmMedium: attr.utmMedium,
      utmCampaign: attr.utmCampaign,
      landingPage: attr.landingPage,
      referrer: attr.referrer,
    };

    if (isLocalDevJsonStoreEnabled()) {
      const lead = createLocalCallbackLead(callbackPayload);
      await notifyNewContactLead(lead);
      return NextResponse.json(
        { ok: true, id: lead.id, mode: "local_dev_json" },
        { status: 201 }
      );
    }

    await ensureDatabaseReady();

    const lead = await prisma.callbackLead.create({
      data: callbackPayload,
    });

    await notifyNewContactLead(lead);

    return NextResponse.json({ ok: true, id: lead.id }, { status: 201 });
  } catch (error) {
    console.error("[api/contact] Failed to create callback lead:", error);
    return NextResponse.json(
      { ok: false, error: "Could not send your message. Please call or WhatsApp us." },
      { status: 500 }
    );
  }
}
