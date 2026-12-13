export type HockeyMarkerKind = "home" | "opponent" | "ball";

export interface HockeyPoint {
  x: number;
  y: number;
}

export interface HockeyMarker extends HockeyPoint {
  id: string;
  label: string;
  kind: HockeyMarkerKind;
  playerId?: string;
  playerName?: string;
}

export interface HockeyArrow {
  id: string;
  from: HockeyPoint;
  to: HockeyPoint;
}

export interface HockeyBoardState {
  markers: HockeyMarker[];
  arrows: HockeyArrow[];
}

export interface HockeyTacticRecord {
  id: string;
  title: string;
  description: string;
  board: HockeyBoardState;
  updatedAt: string;
}

export interface HockeyPlayerRecord {
  id: string;
  name: string;
  jerseyNumber: string | null;
  position: string | null;
  team: string | null;
  notes: string;
  updatedAt: string;
  tactics: HockeyTacticRecord[];
}
