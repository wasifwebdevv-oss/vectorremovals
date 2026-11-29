export interface EstimatorInput {
  vanSize?: string;
  helpers?: string;
  moveType?: string;
  fromFloor?: string;
  fromLift?: string;
  toFloor?: string;
  toLift?: string;
  needsPacking?: boolean;
  needsStorage?: boolean;
}

export interface BallparkEstimate {
  minGbp: number;
  maxGbp: number;
  summary: string;
}

const VAN_BASE_RATES: Record<string, [number, number]> = {
  "small-van": [95, 160],
  "medium-van": [130, 220],
  "lwb-van": [165, 290],
  "luton-van": [220, 390],
  "multi-van": [480, 880],
  "not-sure": [165, 310],
};

const HELPER_ADDON: Record<string, [number, number]> = {
  "driver-only": [0, 0],
  "driver-1-helper": [55, 110],
  "driver-2-helpers": [120, 210],
  "full-crew": [220, 360],
};

const MOVE_TYPE_MULTIPLIER: Record<string, number> = {
  small: 1.0,
  home: 1.25,
  "long-distance": 1.65,
  office: 1.35,
  storage: 1.15,
  packing: 1.1,
  "furniture-collection": 0.9,
  waste: 0.95,
};

function hasStairsPenalty(floor?: string, lift?: string): boolean {
  if (!floor || floor === "ground") return false;
  return lift !== "yes";
}

export function calculateBallparkEstimate(
  input: EstimatorInput
): BallparkEstimate | null {
  if (!input.vanSize && !input.moveType) {
    return null;
  }

  const vanRange = VAN_BASE_RATES[input.vanSize || "not-sure"] ?? [165, 310];
  const helperRange = HELPER_ADDON[input.helpers || "driver-1-helper"] ?? [55, 110];
  const multiplier = MOVE_TYPE_MULTIPLIER[input.moveType || "home"] ?? 1.0;

  let min = (vanRange[0] + helperRange[0]) * multiplier;
  let max = (vanRange[1] + helperRange[1]) * multiplier;

  if (hasStairsPenalty(input.fromFloor, input.fromLift)) {
    min += 25;
    max += 45;
  }
  if (hasStairsPenalty(input.toFloor, input.toLift)) {
    min += 25;
    max += 45;
  }
  if (input.needsPacking) {
    min += 75;
    max += 180;
  }
  if (input.needsStorage) {
    min += 65;
    max += 140;
  }

  const roundedMin = Math.round(min / 5) * 5;
  const roundedMax = Math.round(max / 5) * 5;

  return {
    minGbp: roundedMin,
    maxGbp: Math.max(roundedMax, roundedMin + 40),
    summary: `£${roundedMin} – £${Math.max(roundedMax, roundedMin + 40)}`,
  };
}
