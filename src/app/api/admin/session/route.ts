import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/server/auth/admin";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}
