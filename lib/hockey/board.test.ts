import { test } from "node:test";
import assert from "node:assert/strict";
import { isHockeyBoardState } from "./board";

test("accepts a field hockey board with markers and directional arrows", () => {
  assert.equal(
    isHockeyBoardState({
      markers: [{ id: "p1", label: "H1", kind: "home", x: 25, y: 40 }],
      arrows: [{ id: "a1", from: { x: 25, y: 40 }, to: { x: 70, y: 40 } }],
    }),
    true,
  );
});

test("accepts roster-linked markers and rejects incomplete player identity", () => {
  assert.equal(
    isHockeyBoardState({
      markers: [{
        id: "p1",
        label: "12",
        kind: "home",
        playerId: "player-1",
        playerName: "A Player",
        x: 25,
        y: 40,
      }],
      arrows: [],
    }),
    true,
  );
  assert.equal(
    isHockeyBoardState({
      markers: [{ id: "p1", label: "12", kind: "home", playerId: "player-1", x: 25, y: 40 }],
      arrows: [],
    }),
    false,
  );
});

test("rejects malformed or out-of-bounds board positions", () => {
  assert.equal(
    isHockeyBoardState({
      markers: [{ id: "p1", label: "H1", kind: "home", x: 101, y: 40 }],
      arrows: [],
    }),
    false,
  );
  assert.equal(isHockeyBoardState({ markers: [], arrows: [{ id: "a1", from: null, to: { x: 1, y: 1 } }] }), false);
});

test("limits the number of items stored in a board", () => {
  assert.equal(
    isHockeyBoardState({
      markers: Array.from({ length: 25 }, (_, index) => ({
        id: `p${index}`,
        label: "H",
        kind: "home",
        x: 50,
        y: 50,
      })),
      arrows: [],
    }),
    false,
  );
});
