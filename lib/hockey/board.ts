import type { HockeyBoardState, HockeyMarkerKind, HockeyPoint } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 80;
}

function isPoint(value: unknown): value is HockeyPoint {
  return (
    isRecord(value) &&
    typeof value.x === "number" &&
    Number.isFinite(value.x) &&
    value.x >= 0 &&
    value.x <= 100 &&
    typeof value.y === "number" &&
    Number.isFinite(value.y) &&
    value.y >= 0 &&
    value.y <= 100
  );
}

function isMarkerKind(value: unknown): value is HockeyMarkerKind {
  return value === "home" || value === "opponent" || value === "ball";
}

export function isHockeyBoardState(value: unknown): value is HockeyBoardState {
  if (!isRecord(value) || !Array.isArray(value.markers) || !Array.isArray(value.arrows)) {
    return false;
  }

  if (value.markers.length > 24 || value.arrows.length > 40) {
    return false;
  }

  const validMarkers = value.markers.every(
    (marker) =>
      isRecord(marker) &&
      isId(marker.id) &&
      typeof marker.label === "string" &&
      marker.label.length > 0 &&
      marker.label.length <= 12 &&
      isMarkerKind(marker.kind) &&
      (marker.playerId === undefined || isId(marker.playerId)) &&
      (marker.playerName === undefined ||
        (typeof marker.playerName === "string" && marker.playerName.length > 0 && marker.playerName.length <= 100)) &&
      (marker.playerId === undefined || typeof marker.playerName === "string") &&
      isPoint(marker),
  );

  const validArrows = value.arrows.every(
    (arrow) =>
      isRecord(arrow) &&
      isId(arrow.id) &&
      isPoint(arrow.from) &&
      isPoint(arrow.to),
  );

  return validMarkers && validArrows;
}
