import { prisma } from "@/server/db/prisma";

export async function generateReferenceCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const code = `VR-${randomNum}`;
    const existing = await prisma.quoteLead.findUnique({
      where: { referenceCode: code },
      select: { id: true },
    });
    if (!existing) {
      return code;
    }
  }
  return `VR-${Date.now().toString().slice(-6)}`;
}
