"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { HockeyBoardState, HockeyMarkerKind, HockeyPoint } from "@/lib/hockey/types";

const buttonClass =
  "rounded-lg border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:border-blue-500 hover:text-blue-600 dark:border-zinc-700 dark:text-zinc-300 dark:hover:text-blue-400";
const activeButtonClass = "border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:text-white";

type Tool = "move" | "arrow";

function pointFromEvent(svg: SVGSVGElement, event: ReactPointerEvent<SVGSVGElement>): HockeyPoint {
  const bounds = svg.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100)),
    y: Math.max(0, Math.min(100, ((event.clientY - bounds.top) / bounds.height) * 100)),
  };
}

function makeId(): string {
  return crypto.randomUUID();
}

export default function HockeyField({
  board,
  onChange,
}: {
  board: HockeyBoardState;
  onChange: (board: HockeyBoardState) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const draggingMarkerId = useRef<string | null>(null);
  const [tool, setTool] = useState<Tool>("move");
  const [pendingArrowStart, setPendingArrowStart] = useState<HockeyPoint | null>(null);
  const [selectedObject, setSelectedObject] = useState<{ kind: "marker" | "arrow"; id: string } | null>(null);

  function addMarker(kind: HockeyMarkerKind) {
    if (board.markers.length >= 24) return;
    const sameKind = board.markers.filter((marker) => marker.kind === kind).length;
    const label = kind === "home" ? `H${sameKind + 1}` : kind === "opponent" ? `O${sameKind + 1}` : "B";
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
          x: kind === "home" ? 30 + column * 7 : kind === "opponent" ? 70 - column * 7 : 50,
          y: 30 + row * 9,
        },
      ],
    });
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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={`${buttonClass} ${tool === "move" ? activeButtonClass : ""}`}
          onClick={() => {
            setTool("move");
            setPendingArrowStart(null);
          }}
        >
          Move / select
        </button>
        <button
          type="button"
          className={`${buttonClass} ${tool === "arrow" ? activeButtonClass : ""}`}
          onClick={() => {
            setTool("arrow");
            setPendingArrowStart(null);
            setSelectedObject(null);
          }}
        >
          Draw arrow
        </button>
        <span className="mx-1 hidden h-6 border-l border-zinc-200 sm:inline dark:border-zinc-700" />
        <button type="button" className={buttonClass} disabled={board.markers.length >= 24} onClick={() => addMarker("home")}>
          + Your player
        </button>
        <button type="button" className={buttonClass} disabled={board.markers.length >= 24} onClick={() => addMarker("opponent")}>
          + Opponent
        </button>
        <button
          type="button"
          className={buttonClass}
          disabled={board.markers.length >= 24 || board.markers.some((marker) => marker.kind === "ball")}
          onClick={() => addMarker("ball")}
        >
          + Ball
        </button>
        {selectedObject && (
          <button type="button" className={`${buttonClass} border-red-300 text-red-600`} onClick={deleteSelectedObject}>
            Remove selected
          </button>
        )}
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {tool === "arrow"
          ? pendingArrowStart
            ? "Select the arrow destination."
            : "Select two points on the field to draw an arrow."
          : markerById
            ? `Selected ${markerById.label}. Drag it to move, or remove it.`
            : "Drag markers to position them. Select an arrow to remove it."}
      </p>

      <div className="overflow-hidden rounded-2xl border border-zinc-300 bg-emerald-800 shadow-inner dark:border-zinc-700">
        <svg
          ref={svgRef}
          viewBox="0 0 1000 600"
          role="img"
          aria-label="Interactive field hockey pitch"
          className={`block w-full touch-none ${tool === "arrow" ? "cursor-crosshair" : "cursor-default"}`}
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
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={textFill}
                  fontSize="13"
                  fontWeight="700"
                  pointerEvents="none"
                >
                  {marker.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Your team</span>
        <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-red-600" /> Opponent</span>
        <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-yellow-400" /> Ball / movement</span>
      </div>
    </div>
  );
}
