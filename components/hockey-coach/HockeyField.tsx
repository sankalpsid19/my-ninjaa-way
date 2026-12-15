"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowUpRight, CircleDot, Maximize2, Menu, Minimize2, Move, Shield, Trash2, Users, X } from "lucide-react";
import type { HockeyBoardState, HockeyMarkerKind, HockeyPlayerRecord, HockeyPoint } from "@/lib/hockey/types";

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/30 dark:hover:text-blue-300";
const activeButtonClass = "border-blue-600 bg-blue-600 text-white hover:border-blue-700 hover:bg-blue-700 hover:text-white dark:border-blue-500 dark:bg-blue-600 dark:text-white dark:hover:bg-blue-700";

type Tool = "move" | "arrow";

function pointFromEvent(svg: SVGSVGElement, event: ReactPointerEvent<SVGSVGElement>): HockeyPoint {
  const matrix = svg.getScreenCTM();
  if (!matrix) throw new Error("Unable to map pointer coordinates to the field.");
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const fieldPoint = point.matrixTransform(matrix.inverse());
  return {
    x: Math.max(0, Math.min(100, (fieldPoint.x / 1000) * 100)),
    y: Math.max(0, Math.min(100, (fieldPoint.y / 600) * 100)),
  };
}

function makeId(): string {
  return crypto.randomUUID();
}

export default function HockeyField({
  board,
  players,
  onChange,
}: {
  board: HockeyBoardState;
  players: Pick<HockeyPlayerRecord, "id" | "name" | "jerseyNumber" | "position" | "team">[];
  onChange: (board: HockeyBoardState) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const draggingMarkerId = useRef<string | null>(null);
  const [tool, setTool] = useState<Tool>("move");
  const [pendingArrowStart, setPendingArrowStart] = useState<HockeyPoint | null>(null);
  const [selectedObject, setSelectedObject] = useState<{ kind: "marker" | "arrow"; id: string } | null>(null);
  const [isPlayerPickerOpen, setIsPlayerPickerOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!isExpanded) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isExpanded]);

  useEffect(() => {
    if (!isExpanded) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (isMenuOpen) setIsMenuOpen(false);
      else setIsExpanded(false);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isExpanded, isMenuOpen]);

  function addMarker(kind: Exclude<HockeyMarkerKind, "home">) {
    if (board.markers.length >= 24) return;
    const sameKind = board.markers.filter((marker) => marker.kind === kind).length;
    const label = kind === "opponent" ? `O${sameKind + 1}` : "B";
    const column = sameKind % 4;
    const row = Math.floor(sameKind / 4);
    onChange({
      ...board,
      markers: [
        ...board.markers,
        {
          id: makeId(),
          label,
          kind,
          x: kind === "opponent" ? 70 - column * 7 : 50,
          y: 30 + row * 9,
        },
      ],
    });
  }

  function addPlayer(player: (typeof players)[number]) {
    if (
      board.markers.length >= 24 ||
      board.markers.some((marker) => marker.kind === "home" && marker.playerId === player.id)
    ) {
      return;
    }

    const sameKind = board.markers.filter((marker) => marker.kind === "home").length;
    const initials = player.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
    const label = player.jerseyNumber?.trim() || initials || "?";
    const column = sameKind % 4;
    const row = Math.floor(sameKind / 4);
    onChange({
      ...board,
      markers: [
        ...board.markers,
        {
          id: makeId(),
          label,
          kind: "home",
          playerId: player.id,
          playerName: player.name,
          x: 30 + column * 7,
          y: 30 + row * 9,
        },
      ],
    });
    setIsPlayerPickerOpen(false);
  }

  function handleFieldPointerDown(event: ReactPointerEvent<SVGSVGElement>) {
    const target = event.target as Element;
    if (target.closest("[data-field-object]") || tool !== "arrow" || !svgRef.current) return;
    event.preventDefault();
    const point = pointFromEvent(svgRef.current, event);
    if (!pendingArrowStart) {
      setPendingArrowStart(point);
      return;
    }

    if (board.arrows.length < 40) {
      onChange({
        ...board,
        arrows: [...board.arrows, { id: makeId(), from: pendingArrowStart, to: point }],
      });
    }
    setPendingArrowStart(null);
    setSelectedObject(null);
  }

  function handlePointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    if (!draggingMarkerId.current || !svgRef.current) return;
    const point = pointFromEvent(svgRef.current, event);
    const markerId = draggingMarkerId.current;
    onChange({
      ...board,
      markers: board.markers.map((marker) =>
        marker.id === markerId ? { ...marker, ...point } : marker,
      ),
    });
  }

  function startDragging(event: ReactPointerEvent<SVGGElement>, markerId: string) {
    if (tool !== "move" || !svgRef.current) return;
    event.stopPropagation();
    event.preventDefault();
    draggingMarkerId.current = markerId;
    svgRef.current.setPointerCapture(event.pointerId);
    setSelectedObject({ kind: "marker", id: markerId });
  }

  function finishPointer(event: ReactPointerEvent<SVGSVGElement>) {
    draggingMarkerId.current = null;
    if (svgRef.current?.hasPointerCapture(event.pointerId)) {
      svgRef.current.releasePointerCapture(event.pointerId);
    }
  }

  function deleteSelectedObject() {
    if (!selectedObject) return;
    if (selectedObject.kind === "marker") {
      onChange({ ...board, markers: board.markers.filter((marker) => marker.id !== selectedObject.id) });
    } else {
      onChange({ ...board, arrows: board.arrows.filter((arrow) => arrow.id !== selectedObject.id) });
    }
    setSelectedObject(null);
  }

  const markerById = selectedObject?.kind === "marker"
    ? board.markers.find((marker) => marker.id === selectedObject.id)
    : undefined;
  const labelPlayerById = (id: string) => players.find((player) => player.id === id);

  const editingTools = (
    <div role="group" aria-label="Field editing tools" className="flex flex-wrap gap-2">
      <button
        type="button"
        aria-pressed={tool === "move"}
        className={`${buttonClass} ${tool === "move" ? activeButtonClass : ""}`}
        onClick={() => {
          setTool("move");
          setPendingArrowStart(null);
          setIsMenuOpen(false);
        }}
      >
        <Move size={15} /> Select & move
      </button>
      <button
        type="button"
        aria-pressed={tool === "arrow"}
        className={`${buttonClass} ${tool === "arrow" ? activeButtonClass : ""}`}
        onClick={() => {
          setTool("arrow");
          setPendingArrowStart(null);
          setSelectedObject(null);
          setIsMenuOpen(false);
        }}
      >
        <ArrowUpRight size={15} /> Draw movement
      </button>
    </div>
  );
  const addTools = (
    <div role="group" aria-label="Add to field" className="flex flex-wrap gap-2">
      <button
        type="button"
        className={buttonClass}
        disabled={board.markers.length >= 24 || players.length === 0}
        aria-expanded={isPlayerPickerOpen}
        onClick={() => setIsPlayerPickerOpen((open) => !open)}
      >
        <Users size={15} /> Add player
      </button>
      <button
        type="button"
        className={buttonClass}
        disabled={board.markers.length >= 24}
        onClick={() => {
          addMarker("opponent");
          setIsMenuOpen(false);
        }}
      >
        <Shield size={15} /> Opponent
      </button>
      <button
        type="button"
        className={buttonClass}
        disabled={board.markers.length >= 24 || board.markers.some((marker) => marker.kind === "ball")}
        onClick={() => {
          addMarker("ball");
          setIsMenuOpen(false);
        }}
      >
        <CircleDot size={15} /> Ball
      </button>
      {selectedObject && (
        <button
          type="button"
          className={`${buttonClass} border-red-200 text-red-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:hover:bg-red-950/40`}
          onClick={() => {
            deleteSelectedObject();
            setIsMenuOpen(false);
          }}
        >
          <Trash2 size={15} /> Remove
        </button>
      )}
      <button
        type="button"
        className={buttonClass}
        aria-label={isExpanded ? "Exit full-screen field" : "Expand field to full screen"}
        aria-expanded={isExpanded}
        onClick={() => {
          setIsExpanded((expanded) => !expanded);
          setIsMenuOpen(false);
        }}
      >
        {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        {isExpanded ? "Exit full screen" : "Expand field"}
      </button>
    </div>
  );
  const playerPicker = isPlayerPickerOpen && (
    <div className="max-w-md rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">Choose a player from your roster</p>
        <button
          type="button"
          onClick={() => setIsPlayerPickerOpen(false)}
          className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          Close
        </button>
      </div>
      <ul className="max-h-48 space-y-1 overflow-y-auto">
        {players.map((player) => {
          const isOnField = board.markers.some(
            (marker) => marker.kind === "home" && marker.playerId === player.id,
          );
          return (
            <li key={player.id}>
              <button
                type="button"
                disabled={isOnField || board.markers.length >= 24}
                onClick={() => {
                  addPlayer(player);
                  setIsMenuOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-blue-950/30"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  {player.jerseyNumber || player.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">{player.name}</span>
                  <span className="block truncate text-[11px] text-zinc-500">
                    {[player.position, player.team].filter(Boolean).join(" · ") || "Position not set"}
                  </span>
                </span>
                {isOnField && <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">On field</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <div
      role={isExpanded ? "dialog" : undefined}
      aria-modal={isExpanded ? "true" : undefined}
      aria-label={isExpanded ? "Expanded tactical field" : undefined}
      className={
        isExpanded
          ? "fixed inset-0 z-50 overflow-hidden bg-zinc-950"
          : "space-y-3"
      }
    >
      {!isExpanded && (
        <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/50 sm:flex-row sm:items-center sm:justify-between">
          {editingTools}
          {addTools}
        </div>
      )}

      {!isExpanded && playerPicker}

      <div
        className={`overflow-hidden ${
          isExpanded
            ? "absolute inset-0 flex items-center justify-center bg-zinc-950"
            : "rounded-2xl border border-emerald-900/20 bg-emerald-800 shadow-[0_12px_30px_-18px_rgba(4,120,87,0.65)] dark:border-zinc-700"
        }`}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 1000 600"
          role="img"
          aria-label="Interactive field hockey pitch"
          className={`block w-full touch-none ${isExpanded ? "h-full" : ""} ${tool === "arrow" ? "cursor-crosshair" : "cursor-default"}`}
          onPointerDown={handleFieldPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointer}
          onPointerCancel={finishPointer}
        >
          <defs>
            <marker id="hockey-arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#facc15" />
            </marker>
            <pattern id="hockey-grass" width="56" height="600" patternUnits="userSpaceOnUse">
              <rect width="28" height="600" fill="rgba(255,255,255,0.035)" />
            </pattern>
          </defs>
          <rect width="1000" height="600" fill="#087443" />
          <rect width="1000" height="600" fill="url(#hockey-grass)" />
          <g fill="none" stroke="rgba(255,255,255,0.88)" strokeWidth="3">
            <rect x="28" y="28" width="944" height="544" />
            <line x1="500" y1="28" x2="500" y2="572" />
            <circle cx="500" cy="300" r="72" />
            <circle cx="500" cy="300" r="5" fill="white" />
            <line x1="245" y1="28" x2="245" y2="572" strokeDasharray="9 8" />
            <line x1="755" y1="28" x2="755" y2="572" strokeDasharray="9 8" />
            <path d="M 28 174 A 126 126 0 0 1 28 426" />
            <path d="M 972 174 A 126 126 0 0 0 972 426" />
            <line x1="28" y1="285" x2="28" y2="315" strokeWidth="7" />
            <line x1="972" y1="285" x2="972" y2="315" strokeWidth="7" />
          </g>
          <g fill="rgba(255,255,255,0.6)">
            <circle cx="112" cy="300" r="4" />
            <circle cx="888" cy="300" r="4" />
          </g>

          {board.arrows.map((arrow) => (
            <line
              key={arrow.id}
              data-field-object
              x1={arrow.from.x * 10}
              y1={arrow.from.y * 6}
              x2={arrow.to.x * 10}
              y2={arrow.to.y * 6}
              stroke={selectedObject?.kind === "arrow" && selectedObject.id === arrow.id ? "#fff" : "#facc15"}
              strokeWidth="6"
              strokeLinecap="round"
              markerEnd="url(#hockey-arrowhead)"
              className="cursor-pointer"
              onPointerDown={(event) => {
                event.stopPropagation();
                if (tool === "move") setSelectedObject({ kind: "arrow", id: arrow.id });
              }}
            />
          ))}

          {pendingArrowStart && (
            <circle cx={pendingArrowStart.x * 10} cy={pendingArrowStart.y * 6} r="11" fill="#facc15" opacity="0.85" />
          )}

          {board.markers.map((marker) => {
            const fill = marker.kind === "home" ? "#2563eb" : marker.kind === "opponent" ? "#dc2626" : "#facc15";
            const textFill = marker.kind === "ball" ? "#422006" : "#fff";
            const selected = selectedObject?.kind === "marker" && selectedObject.id === marker.id;
            const rosterPlayer = labelPlayerById(marker.playerId ?? "");
            const playerName = rosterPlayer?.name ?? marker.playerName;
            const playerLabel = rosterPlayer?.jerseyNumber?.trim() || marker.label;
            const playerLabelWidth = Math.min(180, Math.max(64, (playerName?.length ?? 0) * 7 + 16));
            const playerLabelX = Math.max(
              -marker.x * 10 + 4,
              Math.min(1000 - marker.x * 10 - playerLabelWidth - 4, -playerLabelWidth / 2),
            );
            const playerLabelY = marker.y > 88 ? -30 : 24;
            return (
              <g
                key={marker.id}
                data-field-object
                transform={`translate(${marker.x * 10} ${marker.y * 6})`}
                className={tool === "move" ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"}
                onPointerDown={(event) => {
                  if (tool === "move") startDragging(event, marker.id);
                  else event.stopPropagation();
                }}
              >
                {selected && <circle r="26" fill="none" stroke="white" strokeWidth="3" strokeDasharray="4 4" />}
                <circle r="20" fill={fill} stroke="white" strokeWidth="3" />
                <title>{playerName ? `${playerName} · ${playerLabel}` : marker.label}</title>
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={textFill}
                  fontSize="13"
                  fontWeight="700"
                  pointerEvents="none"
                >
                  {playerLabel}
                </text>
                {marker.kind === "home" && playerName && (
                  <g pointerEvents="none">
                    <rect
                      x={playerLabelX}
                      y={playerLabelY}
                      width={playerLabelWidth}
                      height="19"
                      rx="7"
                      fill="rgba(9,9,11,0.9)"
                      stroke="rgba(255,255,255,0.75)"
                      strokeWidth="1"
                    />
                    <text
                      x={playerLabelX + playerLabelWidth / 2}
                      y={playerLabelY + 13}
                      textAnchor="middle"
                      fill="white"
                      fontSize="10"
                      fontWeight="700"
                      textLength={playerLabelWidth - 10}
                      lengthAdjust="spacingAndGlyphs"
                    >
                      {playerName}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      {isExpanded && (
        <>
          <button
            type="button"
            className="absolute right-4 top-4 z-20 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-zinc-900/90 text-white shadow-lg transition hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            aria-label={isMenuOpen ? "Close field controls" : "Open field controls"}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            {isMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          {isMenuOpen && (
            <div className="absolute right-4 top-20 z-20 max-h-[calc(100dvh-6rem)] w-80 max-w-[calc(100vw-2rem)] space-y-3 overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-900/95 p-4 shadow-2xl backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Field controls</p>
              {editingTools}
              {addTools}
              {playerPicker}
              <p role="status" aria-live="polite" className="rounded-lg bg-blue-950/70 px-3 py-2 text-xs leading-5 text-blue-200">
                {tool === "arrow"
                  ? pendingArrowStart
                    ? "Arrow started — select a destination point on the field."
                    : "Draw movement is active — select two points on the field."
                  : markerById
                    ? `Selected ${labelPlayerById(markerById.playerId ?? "")?.name ?? markerById.playerName ?? markerById.label}. Drag to move, or remove the selection.`
                    : "Select & move is active — drag players to reposition them. Select a movement arrow to remove it."}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-blue-600" />Your team</span>
                <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-red-600" />Opponent</span>
                <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-yellow-400" />Ball / movement</span>
              </div>
            </div>
          )}
        </>
      )}
      {!isExpanded && (
        <>
          <p role="status" aria-live="polite" className="rounded-lg bg-blue-50 px-3 py-2 text-xs leading-5 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
            {tool === "arrow"
              ? pendingArrowStart
                ? "Arrow started — select a destination point on the field."
                : "Draw movement is active — select two points on the field."
              : markerById
                ? `Selected ${labelPlayerById(markerById.playerId ?? "")?.name ?? markerById.playerName ?? markerById.label}. Drag to move, or remove the selection.`
                : "Select & move is active — drag players to reposition them. Select a movement arrow to remove it."}
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-blue-600" />Your team</span>
            <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-red-600" />Opponent</span>
            <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-yellow-400" />Ball / movement</span>
          </div>
        </>
      )}
    </div>
  );
}
