"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isHockeyBoardState } from "@/lib/hockey/board";
import type {
  HockeyBoardState,
  HockeyPlayerRecord,
  HockeyTacticRecord,
} from "@/lib/hockey/types";

const HOCKEY_COACH_PATH = "/hockey-coach";

async function requireCoachId(): Promise<string> {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    throw new Error("Sign in to access your hockey coaching records.");
  }
  return userId;
}

function normalizeOptional(value: string | undefined, field: string, maxLength: number): string | null {
  const normalized = value?.trim() ?? "";
  if (normalized.length > maxLength) {
    throw new Error(`${field} must be ${maxLength} characters or fewer.`);
  }
  return normalized || null;
}

function normalizePlayerInput(input: {
  name: string;
  jerseyNumber?: string;
  position?: string;
  team?: string;
  notes?: string;
}) {
  const name = input.name.trim();
  if (!name || name.length > 100) {
    throw new Error("Player name is required and must be 100 characters or fewer.");
  }

  const notes = input.notes?.trim() ?? "";
  if (notes.length > 4000) {
    throw new Error("Coach notes must be 4,000 characters or fewer.");
  }

  return {
    name,
    jerseyNumber: normalizeOptional(input.jerseyNumber, "Jersey number", 8),
    position: normalizeOptional(input.position, "Position", 50),
    team: normalizeOptional(input.team, "Team", 100),
    notes,
  };
}

function toTacticRecord(tactic: {
  id: string;
  title: string;
  description: string;
  board: Prisma.JsonValue;
  updatedAt: Date;
}): HockeyTacticRecord {
  if (!isHockeyBoardState(tactic.board)) {
    throw new Error(`Tactic ${tactic.id} contains invalid board data.`);
  }
  return {
    id: tactic.id,
    title: tactic.title,
    description: tactic.description,
    board: tactic.board,
    updatedAt: tactic.updatedAt.toISOString(),
  };
}

function toPrismaBoard(board: HockeyBoardState): Prisma.InputJsonObject {
  const markers: Prisma.InputJsonObject[] = board.markers.map((marker) => ({
    id: marker.id,
    label: marker.label,
    kind: marker.kind,
    x: marker.x,
    y: marker.y,
    ...(marker.playerId && marker.playerName
      ? { playerId: marker.playerId, playerName: marker.playerName }
      : {}),
  }));
  const arrows: Prisma.InputJsonObject[] = board.arrows.map((arrow) => ({
    id: arrow.id,
    from: { x: arrow.from.x, y: arrow.from.y },
    to: { x: arrow.to.x, y: arrow.to.y },
  }));
  return { markers, arrows };
}

function toPlayerRecord(player: {
  id: string;
  name: string;
  jerseyNumber: string | null;
  position: string | null;
  team: string | null;
  notes: string;
  updatedAt: Date;
  tactics: {
    id: string;
    title: string;
    description: string;
    board: Prisma.JsonValue;
    updatedAt: Date;
  }[];
}): HockeyPlayerRecord {
  return {
    id: player.id,
    name: player.name,
    jerseyNumber: player.jerseyNumber,
    position: player.position,
    team: player.team,
    notes: player.notes,
    updatedAt: player.updatedAt.toISOString(),
    tactics: player.tactics.map(toTacticRecord),
  };
}

export async function getHockeyPlayers(): Promise<HockeyPlayerRecord[]> {
  const coachId = await requireCoachId();
  const players = await prisma.hockeyPlayer.findMany({
    where: { coachId },
    include: {
      tactics: { orderBy: { updatedAt: "desc" } },
    },
    orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
  });
  return players.map(toPlayerRecord);
}

export async function createHockeyPlayer(input: {
  name: string;
  jerseyNumber?: string;
  position?: string;
  team?: string;
  notes?: string;
}) {
  const coachId = await requireCoachId();
  const player = await prisma.hockeyPlayer.create({
    data: { ...normalizePlayerInput(input), coachId },
    include: { tactics: true },
  });
  revalidatePath(HOCKEY_COACH_PATH);
  return { success: true as const, player: toPlayerRecord(player) };
}

export async function updateHockeyPlayer(
  id: string,
  input: {
    name: string;
    jerseyNumber?: string;
    position?: string;
    team?: string;
    notes?: string;
  },
) {
  const coachId = await requireCoachId();
  const result = await prisma.hockeyPlayer.updateMany({
    where: { id, coachId },
    data: normalizePlayerInput(input),
  });
  if (result.count !== 1) {
    return { success: false as const, error: "Player not found in your coaching records." };
  }

  const player = await prisma.hockeyPlayer.findFirstOrThrow({
    where: { id, coachId },
    include: { tactics: { orderBy: { updatedAt: "desc" } } },
  });
  revalidatePath(HOCKEY_COACH_PATH);
  return { success: true as const, player: toPlayerRecord(player) };
}

export async function deleteHockeyPlayer(id: string) {
  const coachId = await requireCoachId();
  const result = await prisma.hockeyPlayer.deleteMany({ where: { id, coachId } });
  if (result.count !== 1) {
    return { success: false as const, error: "Player not found in your coaching records." };
  }
  revalidatePath(HOCKEY_COACH_PATH);
  return { success: true as const };
}

export async function saveHockeyTactic(input: {
  id?: string;
  playerId: string;
  title: string;
  description?: string;
  board: HockeyBoardState;
}) {
  const coachId = await requireCoachId();
  const title = input.title.trim();
  const description = input.description?.trim() ?? "";
  if (!title || title.length > 100) {
    throw new Error("Strategy name is required and must be 100 characters or fewer.");
  }
  if (description.length > 2000) {
    throw new Error("Strategy notes must be 2,000 characters or fewer.");
  }
  if (!isHockeyBoardState(input.board)) {
    throw new Error("The field diagram contains invalid or too many markers.");
  }

  const player = await prisma.hockeyPlayer.findFirst({
    where: { id: input.playerId, coachId },
    select: { id: true },
  });
  if (!player) {
    return { success: false as const, error: "Player not found in your coaching records." };
  }

  const data = {
    title,
    description,
    board: toPrismaBoard(input.board),
  };
  const tactic = input.id
    ? await prisma.hockeyTactic.updateMany({
        where: { id: input.id, playerId: player.id },
        data,
      }).then(async (result) => {
        if (result.count !== 1) {
          return null;
        }
        return prisma.hockeyTactic.findUniqueOrThrow({ where: { id: input.id } });
      })
    : await prisma.hockeyTactic.create({
        data: { ...data, playerId: player.id },
      });

  if (!tactic) {
    return { success: false as const, error: "Strategy not found for this player." };
  }

  revalidatePath(HOCKEY_COACH_PATH);
  return { success: true as const, tactic: toTacticRecord(tactic) };
}

export async function deleteHockeyTactic(id: string, playerId: string) {
  const coachId = await requireCoachId();
  const player = await prisma.hockeyPlayer.findFirst({
    where: { id: playerId, coachId },
    select: { id: true },
  });
  if (!player) {
    return { success: false as const, error: "Player not found in your coaching records." };
  }
  const result = await prisma.hockeyTactic.deleteMany({
    where: { id, playerId: player.id },
  });
  if (result.count !== 1) {
    return { success: false as const, error: "Strategy not found for this player." };
  }
  revalidatePath(HOCKEY_COACH_PATH);
  return { success: true as const };
}
