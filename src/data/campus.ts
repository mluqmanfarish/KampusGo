import type { CampusNode } from '../types';

export const CAMPUS_NODES: CampusNode[] = [
  {
    id: 'cafe-rbsb',
    name: 'RBSB',
    shortName: 'RBSB',
    type: 'cafe',
    x: 470,
    y: 275,
    zone: 'Darul Al-Hikmah · Mimar Sinan',
    walkMinutesFromQuad: 2,
  },
  {
    id: 'cafe-biruni',
    name: 'CAFE BIRUNI',
    shortName: 'Cafe Biruni',
    type: 'cafe',
    x: 685,
    y: 445,
    zone: 'Mahallah Biruni · Sejahtera',
    walkMinutesFromQuad: 4,
  },
  {
    id: 'cafe-umamah',
    name: 'CAFE UMAMAH',
    shortName: 'Cafe Umamah',
    type: 'cafe',
    x: 615,
    y: 165,
    zone: 'Mahallah Umamah',
    walkMinutesFromQuad: 4,
  },
  {
    id: 'cafe-mega',
    name: 'CAFE MEGA TRADING',
    shortName: 'Mega Trading',
    type: 'cafe',
    x: 325,
    y: 315,
    zone: 'Al-Jurjani · Al-Khalil',
    walkMinutesFromQuad: 3,
  },
  {
    id: 'cafe-azdah',
    name: 'CAFE AZDAH',
    shortName: 'Cafe Azdah',
    type: 'cafe',
    x: 500,
    y: 185,
    zone: 'Mahallah Azdah',
    walkMinutesFromQuad: 4,
  },
  {
    id: 'parcel-hub',
    name: 'Darul Al-Hikmah Parcel Hub',
    shortName: 'Parcel Hub',
    type: 'parcel_hub',
    x: 555,
    y: 350,
    zone: 'Student Centre · Darul Al-Hikmah',
    walkMinutesFromQuad: 1,
  },
  {
    id: 'mahallah-zahrawi',
    name: 'Mahallah Zahrawi',
    shortName: 'M. Zahrawi',
    type: 'dorm',
    x: 785,
    y: 195,
    zone: "Brother's Mahallah",
    walkMinutesFromQuad: 5,
  },
  {
    id: 'mahallah-biruni',
    name: 'Mahallah Biruni',
    shortName: 'M. Biruni',
    type: 'dorm',
    x: 785,
    y: 425,
    zone: "Brother's Mahallah",
    walkMinutesFromQuad: 6,
  },
  {
    id: 'mahallah-aishah',
    name: 'Mahallah Aishah',
    shortName: 'M. Aishah',
    type: 'dorm',
    x: 695,
    y: 205,
    zone: 'East Mahallah',
    walkMinutesFromQuad: 4,
  },
  {
    id: 'mahallah-umamah',
    name: 'Mahallah Umamah',
    shortName: 'M. Umamah',
    type: 'dorm',
    x: 635,
    y: 118,
    zone: "Sister's Mahallah",
    walkMinutesFromQuad: 5,
  },
  {
    id: 'mahallah-fatimah',
    name: 'Mahallah Fatimah',
    shortName: 'M. Fatimah',
    type: 'dorm',
    x: 600,
    y: 232,
    zone: "Sister's Mahallah",
    walkMinutesFromQuad: 4,
  },
  {
    id: 'mahallah-azdah',
    name: 'Mahallah Azdah',
    shortName: 'M. Azdah',
    type: 'dorm',
    x: 525,
    y: 138,
    zone: "Sister's Mahallah",
    walkMinutesFromQuad: 5,
  },
];

// Undirected CFS IIUM Gambang Campus pedestrian & shuttle footpath graph
const CAMPUS_EDGES: [string, string][] = [
  ['cafe-mega', 'cafe-rbsb'],
  ['cafe-mega', 'parcel-hub'],
  ['cafe-rbsb', 'parcel-hub'],
  ['cafe-rbsb', 'cafe-azdah'],
  ['cafe-rbsb', 'mahallah-fatimah'],
  ['parcel-hub', 'mahallah-fatimah'],
  ['parcel-hub', 'mahallah-aishah'],
  ['parcel-hub', 'cafe-biruni'],
  ['cafe-biruni', 'mahallah-biruni'],
  ['cafe-azdah', 'mahallah-azdah'],
  ['cafe-azdah', 'mahallah-fatimah'],
  ['cafe-umamah', 'mahallah-umamah'],
  ['cafe-umamah', 'mahallah-fatimah'],
  ['cafe-umamah', 'mahallah-aishah'],
  ['mahallah-azdah', 'mahallah-umamah'],
  ['mahallah-fatimah', 'mahallah-aishah'],
  ['mahallah-aishah', 'mahallah-zahrawi'],
  ['mahallah-zahrawi', 'mahallah-biruni'],
];

export function getCampusNode(id: string): CampusNode {
  return CAMPUS_NODES.find((n) => n.id === id) || CAMPUS_NODES[0];
}

export function getEdgeList(): { from: CampusNode; to: CampusNode }[] {
  return CAMPUS_EDGES.map(([a, b]) => ({
    from: getCampusNode(a),
    to: getCampusNode(b),
  }));
}

export function findCampusPath(startId: string, endId: string): CampusNode[] {
  if (startId === endId) return [getCampusNode(startId)];
  const adj = new Map<string, string[]>();
  for (const [a, b] of CAMPUS_EDGES) {
    adj.set(a, [...(adj.get(a) || []), b]);
    adj.set(b, [...(adj.get(b) || []), a]);
  }
  const queue: string[][] = [[startId]];
  const visited = new Set<string>([startId]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const last = path[path.length - 1];
    if (last === endId) {
      return path.map(getCampusNode);
    }
    for (const neighbor of adj.get(last) || []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push([...path, neighbor]);
      }
    }
  }
  return [getCampusNode(startId), getCampusNode(endId)];
}

export function computeRouteDistanceMeters(nodes: CampusNode[]): number {
  let total = 0;
  for (let i = 0; i < nodes.length - 1; i++) {
    const dx = nodes[i + 1].x - nodes[i].x;
    const dy = nodes[i + 1].y - nodes[i].y;
    total += Math.hypot(dx, dy) * 1.45;
  }
  return Math.max(120, Math.round(total));
}

export function interpolatePointOnPath(
  nodes: CampusNode[],
  progressPct: number
): { x: number; y: number } {
  if (nodes.length === 0) return { x: 500, y: 300 };
  if (nodes.length === 1 || progressPct <= 0) return { x: nodes[0].x, y: nodes[0].y };
  if (progressPct >= 100) {
    const last = nodes[nodes.length - 1];
    return { x: last.x, y: last.y };
  }

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < nodes.length - 1; i++) {
    const len = Math.hypot(nodes[i + 1].x - nodes[i].x, nodes[i + 1].y - nodes[i].y);
    segLengths.push(len);
    totalLen += len;
  }

  let target = (progressPct / 100) * totalLen;
  for (let i = 0; i < segLengths.length; i++) {
    if (target <= segLengths[i] || i === segLengths.length - 1) {
      const ratio = segLengths[i] === 0 ? 0 : target / segLengths[i];
      return {
        x: nodes[i].x + (nodes[i + 1].x - nodes[i].x) * ratio,
        y: nodes[i].y + (nodes[i + 1].y - nodes[i].y) * ratio,
      };
    }
    target -= segLengths[i];
  }
  return { x: nodes[0].x, y: nodes[0].y };
}
