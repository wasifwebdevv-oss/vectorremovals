import { NextResponse } from "next/server";
import {
  extractUkOutcode,
  isValidUkPostcode,
  isValidUkPostcodeOrOutcode,
  normalizeUkPostcode,
} from "@/lib/quoteCalculator";

interface PostcodesIoLookup {
  status: number;
  result?: {
    postcode?: string;
    outcode?: string;
    latitude?: number | null;
    longitude?: number | null;
  };
}

interface ResolvedCoords {
  label: string;
  latitude: number;
  longitude: number;
  precision: "exact" | "outcode";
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

async function fetchCoords(
  url: string,
  fallbackLabel: string,
  precision: "exact" | "outcode"
): Promise<ResolvedCoords | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4500),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as PostcodesIoLookup;
    if (
      data.status !== 200 ||
      !data.result ||
      typeof data.result.latitude !== "number" ||
      typeof data.result.longitude !== "number"
    ) {
      return null;
    }

    return {
      label: data.result.postcode || fallbackLabel,
      latitude: data.result.latitude,
      longitude: data.result.longitude,
      precision,
    };
  } catch {
    return null;
  }
}

async function lookupUkPostcodeResilient(
  normalizedInput: string
): Promise<ResolvedCoords | null> {
  const compact = encodeURIComponent(normalizedInput.replace(/\s+/g, ""));

  if (isValidUkPostcode(normalizedInput)) {
    // Tier 1: active full UK postcode
    const active = await fetchCoords(
      `https://api.postcodes.io/postcodes/${compact}`,
      normalizedInput,
      "exact"
    );
    if (active) return active;

    // Tier 2: terminated UK postcode
    const terminated = await fetchCoords(
      `https://api.postcodes.io/terminated_postcodes/${compact}`,
      normalizedInput,
      "exact"
    );
    if (terminated) return terminated;
  }

  // Tier 3: outward postcode district centroid (handles new builds, test postcodes like E11 2AB, and outcode-only entries like E11)
  const outcode = extractUkOutcode(normalizedInput);
  if (!outcode) return null;

  return fetchCoords(
    `https://api.postcodes.io/outcodes/${encodeURIComponent(outcode)}`,
    normalizedInput,
    "outcode"
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawFrom = searchParams.get("from") || "";
  const rawTo = searchParams.get("to") || "";

  if (!isValidUkPostcodeOrOutcode(rawFrom) || !isValidUkPostcodeOrOutcode(rawTo)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Enter valid UK postcodes (e.g. E11 1AA or E11) for both pickup and drop-off.",
      },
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
      precision: "exact",
      source: "exact-match",
    });
  }

  try {
    const [fromGeo, toGeo] = await Promise.all([
      lookupUkPostcodeResilient(fromPostcode),
      lookupUkPostcodeResilient(toPostcode),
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
    const precision =
      fromGeo.precision === "outcode" || toGeo.precision === "outcode"
        ? "outcode"
        : "exact";

    return NextResponse.json({
      ok: true,
      distanceMiles: estimatedRoadMiles,
      fromPostcode: fromGeo.label,
      toPostcode: toGeo.label,
      precision,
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
