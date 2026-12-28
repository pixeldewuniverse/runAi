import type { AgentId, RoomId } from "@/lib/agents";

export type Spot = { x: number; z: number; face: number };
type P = [x: number, z: number];

/** Floor areas: center and size, in meters. x goes right, z comes toward the viewer. */
export const AREAS: Record<RoomId, { x: number; z: number; w: number; d: number }> = {
  riset: { x: -5.55, z: -5.3, w: 6.5, d: 4.8 },
  studio: { x: 3.4, z: -5.3, w: 10.6, d: 4.8 },
  brainstorm: { x: -4.4, z: 0.1, w: 8.8, d: 4.8 },
  render: { x: 5, z: 0.1, w: 7.4, d: 4.8 },
  lounge: { x: 0, z: 5.4, w: 17.4, d: 4.6 },
};

export const TABLE: P = [-4.6, 0.2];
const around = (deg: number): Spot => {
  const a = (deg * Math.PI) / 180;
  return { x: TABLE[0] + Math.cos(a) * 2, z: TABLE[1] + Math.sin(a) * 2, face: Math.atan2(-Math.cos(a), -Math.sin(a)) };
};
const SEAT_ANGLE: Partial<Record<AgentId, number>> = { pm: 295, architect: 252, critic: 208, facilitator: 165 };

/** Where each agent works. Desks stand 0.95 in front of the seat. */
export const SEATS: Record<AgentId, Spot> = {
  scout: { x: -7.2, z: -5.3, face: 0.25 },
  researcher: { x: -4.4, z: -5.3, face: 0.25 },
  strategist: { x: -0.1, z: -6.5, face: 0.25 },
  scriptwriter: { x: 3.2, z: -6.5, face: 0.25 },
  reviewer: { x: 6.5, z: -6.5, face: 0.25 },
  director: { x: -0.1, z: -4.4, face: 0.25 },
  publisher: { x: 3.2, z: -4.4, face: 0.25 },
  deckmaker: { x: 6.5, z: -4.4, face: 0.25 },
  voice: { x: 3.4, z: 0.1, face: 0.25 },
  editor: { x: 6.5, z: 0.1, face: 0.25 },
  facilitator: around(165),
  critic: around(208),
  architect: around(252),
  pm: around(295),
};

/** Resting places in the lounge, one per agent. */
export const REST: Record<AgentId, Spot> = {
  scout: { x: -7.4, z: 4.35, face: 0.5 },
  strategist: { x: -6.1, z: 4.35, face: 0.3 },
  scriptwriter: { x: -4.8, z: 4.35, face: -0.2 },
  researcher: { x: -7.2, z: 6.7, face: 1.1 },
  reviewer: { x: -3.7, z: 6.5, face: -0.5 },
  director: { x: -1.9, z: 4.3, face: 0.7 },
  publisher: { x: -0.7, z: 5.3, face: -0.6 },
  deckmaker: { x: -1.5, z: 6.8, face: 0.5 },
  voice: { x: 1.5, z: 4.5, face: 0.4 },
  editor: { x: 2.7, z: 5.4, face: -0.4 },
  facilitator: { x: 1.4, z: 6.8, face: 0.6 },
  critic: { x: 4.4, z: 6.6, face: 0.2 },
  architect: { x: 5.2, z: 4.9, face: 0.4 },
  pm: { x: 7.3, z: 5.4, face: 0.1 },
};

const DOOR: P = [0.75, 2.75]; // lounge ↔ hallway
const HALL: P = [0.75, -2.5]; // hallway ↔ back rooms

/** Way from the lounge door to an agent's seat, going around the furniture. */
function toSeat(id: AgentId): P[] {
  const s = SEATS[id];
  const angle = SEAT_ANGLE[id];
  if (angle !== undefined) {
    const arc: P[] = [];
    for (let a = 330; a > angle; a -= 22) arc.push([TABLE[0] + Math.cos((a * Math.PI) / 180) * 2.1, TABLE[1] + Math.sin((a * Math.PI) / 180) * 2.1]);
    return [DOOR, [0.75, -0.9], ...arc, [s.x, s.z]];
  }
  if (id === "voice" || id === "editor") return [DOOR, [0.75, -1], [s.x, -1], [s.x, s.z]];
  const side = s.x + 1.6;
  return [DOOR, HALL, [side, -2.5], [side, s.z], [s.x, s.z]];
}

export function route(id: AgentId, from: RoomId, to: RoomId): P[] {
  const seat = toSeat(id);
  const rest: P = [REST[id].x, REST[id].z];
  if (to === "lounge") return from === "lounge" ? [rest] : [...seat.slice(0, -1).reverse(), rest];
  return seat;
}
