import { NextResponse } from "next/server";
import { isValidUkPostcode, normalizeUkPostcode } from "@/lib/quoteCalculator";

interface PostcodesIoResult {
  status: number;
  result?: {
    postcode: string;
    latitude: number;
    longitude: number;
  };
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadiusMiles = 3958.8;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * earthRadiusMiles * Math.asin(Math.sqrt(a));
}

async function lookupPostcode(postcode: string) {
  const compact = encodeURIComponent(postcode.replace(/\s+/g, ""));
  const res = await fetch(`https://api.postcodes.io/postcodes/${compact}`, {
    signal: AbortSignal.timeout(4500),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as PostcodesIoResult;
  if (data.status !== 200 || !data.result) return null;
  return data.result;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawFrom = searchParams.get("from") || "";
  const rawTo = searchParams.get("to") || "";

  if (!isValidUkPostcode(rawFrom) || !isValidUkPostcode(rawTo)) {
    return NextResponse.json(
      { ok: false, error: "Enter valid full UK postcodes for both pickup and drop-off." },
      { status: 400 }
    );
  }

  const fromPostcode = normalizeUkPostcode(rawFrom);
  const toPostcode = normalizeUkPostcode(rawTo);

  if (fromPostcode === toPostcode) {
    return NextResponse.json({
      ok: true,
      distanceMiles: 0,
      fromPostcode,
      toPostcode,
      source: "exact-match",
    });
  }

  try {
    const [fromGeo, toGeo] = await Promise.all([
      lookupPostcode(fromPostcode),
      lookupPostcode(toPostcode),
    ]);

    if (!fromGeo || !toGeo) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Could not verify one of the postcodes automatically — please enter estimated road miles manually.",
        },
        { status: 404 }
      );
    }

    const straightLineMiles = haversineMiles(
      fromGeo.latitude,
      fromGeo.longitude,
      toGeo.latitude,
      toGeo.longitude
    );
    // Apply 1.25 UK road winding factor over straight-line distance
    const estimatedRoadMiles = Math.max(1, Math.round(straightLineMiles * 1.25));

    return NextResponse.json({
      ok: true,
      distanceMiles: estimatedRoadMiles,
      fromPostcode: fromGeo.postcode,
      toPostcode: toGeo.postcode,
      source: "postcodes.io",
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Distance lookup is temporarily unavailable — please enter estimated road miles manually.",
      },
      { status: 503 }
    );
  }
}
