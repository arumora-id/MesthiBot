import { mixHex, SHAPE_BY_ID } from "@norbert_bodziony/bloub";

export const FAUNA = [
  { id: "komodo", name: "Komodo" },
  { id: "orangutan", name: "Orangutan" },
  { id: "tarsius", name: "Tarsius" },
  { id: "jalak", name: "Jalak Bali" },
  { id: "cendrawasih", name: "Cendrawasih" },
  { id: "anoa", name: "Anoa" },
  { id: "babirusa", name: "Babirusa" },
  { id: "badak", name: "Badak Jawa" },
  { id: "elang", name: "Elang Jawa" },
  { id: "maleo", name: "Maleo" },
] as const;

export type FaunaId = (typeof FAUNA)[number]["id"];

export interface FaunaLayers {
  back: string;
  front: string;
}

type Point = readonly [number, number];

const RADIUS = 100;
const STEPS = 64;
const TAU = Math.PI * 2;

const FAUNA_MARK = "~";

function isFaunaId(value: string): value is FaunaId {
  return FAUNA.some((entry) => entry.id === value);
}

function seedHead(seed: string): string {
  return seed.split(":")[0] ?? seed;
}

export function chosenFauna(seed: string): FaunaId | null {
  const head = seedHead(seed);
  const mark = head.lastIndexOf(FAUNA_MARK);
  if (mark <= 0) return null;
  const name = head.slice(mark + 1);
  return isFaunaId(name) ? name : null;
}

export function faunaSeedBase(agentId: string, fauna: FaunaId | null): string {
  return fauna ? `${agentId}${FAUNA_MARK}${fauna}` : agentId;
}

export function faunaForSeed(seed: string): FaunaId {
  const chosen = chosenFauna(seed);
  if (chosen) return chosen;
  let hash = 0x811c9dc5;
  const value = `${seedHead(seed)}:fauna`;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  const entry = FAUNA[(hash >>> 0) % FAUNA.length];
  return entry ? entry.id : "komodo";
}

function outline(shape: string): (degrees: number, factor?: number) => Point {
  const radii = SHAPE_BY_ID.get(shape)?.radii ?? [];
  return (degrees, factor = 1) => {
    const angle = (((degrees * Math.PI) / 180) % TAU + TAU) % TAU;
    const position = (angle / TAU) * STEPS;
    const low = Math.floor(position) % STEPS;
    const high = (low + 1) % STEPS;
    const t = position - Math.floor(position);
    const r = ((radii[low] ?? 1) * (1 - t) + (radii[high] ?? 1) * t) * RADIUS * factor;
    return [round(Math.cos(angle) * r), round(Math.sin(angle) * r)];
  };
}

function bodyPath(shape: string): string {
  const at = outline(shape);
  const points: string[] = [];
  for (let step = 0; step < STEPS; step += 1) {
    const [x, y] = at((step / STEPS) * 360);
    points.push(`${step === 0 ? "M" : "L"}${x} ${y}`);
  }
  return `${points.join("")}Z`;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function clip(id: string, shape: string, content: string): string {
  return `<defs><clipPath id="${id}"><path d="${bodyPath(shape)}"/></clipPath></defs><g clip-path="url(#${id})">${content}</g>`;
}

function shade(color: string, amount: number): string {
  return mixHex(color, "#000000", amount);
}

function tint(color: string, amount: number): string {
  return mixHex(color, "#ffffff", amount);
}


function beak(y: number, width: number, height: number, color: string): string {
  return `<path d="M${-width / 2} ${y}H${width / 2}L0 ${y + height}Z" fill="${color}" stroke="${color}" stroke-width="5" stroke-linejoin="round"/>`;
}

function feather(from: Point, to: Point, bend: number, color: string, width: number, edge?: string): string {
  const mid: Point = [(from[0] + to[0]) / 2 + bend, (from[1] + to[1]) / 2];
  const d = `M${from[0]} ${from[1]}Q${round(mid[0])} ${round(mid[1])} ${to[0]} ${to[1]}`;
  const outlinePath = edge
    ? `<path d="${d}" stroke="${edge}" stroke-width="${width + 4}" stroke-linecap="round" fill="none"/>`
    : "";
  return `${outlinePath}<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none"/>`;
}

interface FaunaInput {
  shape: string;
  color: string;
  id: string;
}

const DRAW: Readonly<Record<FaunaId, (input: FaunaInput) => FaunaLayers>> = {
  komodo({ shape, id }) {
    const at = outline(shape);
    const [bx, by] = at(90, 0.96);
    const tongue = `<path d="M${bx} ${by}V${by + 26}M${bx} ${by + 26}L${bx - 10} ${by + 38}M${bx} ${by + 26}L${bx + 10} ${by + 38}" stroke="#f0bf3a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    let dots = "";
    for (let y = -110; y <= 110; y += 20) {
      if (y > -60 && y < 34) continue;
      for (let x = -110 + (y % 40 === 0 ? 0 : 10); x <= 110; x += 20) dots += `<circle cx="${x}" cy="${y}" r="4.2"/>`;
    }
    const front = clip(id, shape, `<g fill="#000" opacity=".14">${dots}</g>`);
    return { back: tongue, front };
  },
  orangutan({ shape, color, id }) {
    const at = outline(shape);
    const hair = shade(color, 0.18);
    const top = at(-90, 0.9);
    const back = [
      feather([top[0] - 22, top[1] + 6], [top[0] - 34, top[1] - 26], -6, hair, 11),
      feather([top[0], top[1]], [top[0] + 4, top[1] - 34], -8, hair, 11),
      feather([top[0] + 22, top[1] + 6], [top[0] + 38, top[1] - 22], 6, hair, 11),
    ].join("");
    const front =
      clip(id, shape, `<ellipse cx="0" cy="66" rx="52" ry="36" fill="${tint(color, 0.45)}"/>`) +
      `<path d="M-18 70Q0 80 18 70" stroke="${shade(color, 0.45)}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
    return { back, front };
  },
  tarsius({ shape, color }) {
    const at = outline(shape);
    const ear = ([x, y]: Point) =>
      `<circle cx="${x}" cy="${y}" r="36" fill="${color}"/><circle cx="${x}" cy="${y}" r="22" fill="#ebb89b"/>`;
    const front = `<path d="M-9 46H9L0 56Z" fill="${shade(color, 0.5)}" stroke="${shade(color, 0.5)}" stroke-width="4" stroke-linejoin="round"/>`;
    return { back: ear(at(-132, 1.02)) + ear(at(-48, 1.02)), front };
  },
  jalak({ shape, id }) {
    const at = outline(shape);
    const top = at(-90, 0.88);
    const white = "#f6f5f0";
    const edge = "#cfc9bd";
    const back = [
      feather([top[0] - 18, top[1] + 8], [top[0] - 36, top[1] - 34], -4, white, 9, edge),
      feather([top[0] - 6, top[1] + 4], [top[0] - 10, top[1] - 46], -6, white, 9, edge),
      feather([top[0] + 8, top[1] + 4], [top[0] + 14, top[1] - 44], 6, white, 9, edge),
      feather([top[0] + 20, top[1] + 8], [top[0] + 40, top[1] - 30], 4, white, 9, edge),
    ].join("");
    const wings = clip(
      id,
      shape,
      `<ellipse cx="-96" cy="70" rx="38" ry="26" fill="#1c1c1c"/><ellipse cx="96" cy="70" rx="38" ry="26" fill="#1c1c1c"/>`,
    );
    return { back, front: wings + beak(38, 26, 22, "#e7bf4e") };
  },
  cendrawasih({ shape, id }) {
    const at = outline(shape);
    const fan = (side: number) => {
      const [x, y] = at(side < 0 ? 150 : 30, 0.8);
      return [0, 1, 2, 3]
        .map((index) => {
          const angle = side * (40 + index * 13);
          const fill = index % 2 ? "#f6d468" : "#f0aa2c";
          return `<ellipse cx="${round(x + side * 14)}" cy="${round(y - 30)}" rx="12" ry="40" fill="${fill}" transform="rotate(${angle} ${x} ${y})"/>`;
        })
        .join("");
    };
    const front =
      clip(
        id,
        shape,
        `<ellipse cx="0" cy="-108" rx="110" ry="46" fill="#f2c230"/><ellipse cx="0" cy="92" rx="62" ry="34" fill="#1f9d6b"/>`,
      ) + beak(40, 18, 16, "#a9bdd2");
    return { back: fan(-1) + fan(1), front };
  },
  anoa({ shape, color, id }) {
    const at = outline(shape);
    const hornColor = "#8e7b69";
    const horn = ([x, y]: Point, side: number) =>
      `<path d="M${x - side * 12} ${y + 14}L${round(x + side * 20)} ${y - 48}L${x + side * 14} ${y + 16}Z" fill="${hornColor}" stroke="${hornColor}" stroke-width="6" stroke-linejoin="round"/>`;
    const ear = ([x, y]: Point, side: number) =>
      `<ellipse cx="${x}" cy="${y}" rx="26" ry="11" fill="${shade(color, 0.12)}" transform="rotate(${side * 18} ${x} ${y})"/>`;
    const back = horn(at(-118, 0.86), -1) + horn(at(-62, 0.86), 1) + ear(at(-158, 1.06), -1) + ear(at(-22, 1.06), 1);
    const front =
      clip(id, shape, `<ellipse cx="0" cy="66" rx="44" ry="30" fill="#000" opacity=".22"/>`);
    return { back, front };
  },
  babirusa({ shape, color, id }) {
    const at = outline(shape);
    const ear = ([x, y]: Point, side: number) =>
      `<path d="M${x - side * 16} ${y + 10}L${x + side * 6} ${y - 30}L${x + side * 20} ${y + 14}Z" fill="${color}" stroke="${color}" stroke-width="6" stroke-linejoin="round"/>`;
    const tusk = (side: number) =>
      `<path d="M${side * 16} ${50}Q${side * 56} ${14} ${side * 66} ${-42}" stroke="#f3ead6" stroke-width="7" stroke-linecap="round" fill="none"/>`;
    const front =
      clip(id, shape, `<ellipse cx="0" cy="62" rx="32" ry="22" fill="#fff" opacity=".3"/>`) +
      tusk(-1) +
      tusk(1);
    return { back: ear(at(-124, 0.95), -1) + ear(at(-56, 0.95), 1), front };
  },
  badak({ shape, color, id }) {
    const at = outline(shape);
    const ear = ([x, y]: Point, side: number) =>
      `<ellipse cx="${x}" cy="${y}" rx="13" ry="26" fill="${color}" transform="rotate(${side * 24} ${x} ${y})"/><ellipse cx="${x}" cy="${y}" rx="6" ry="15" fill="${shade(color, 0.25)}" transform="rotate(${side * 24} ${x} ${y})"/>`;
    const horn = shade(color, 0.32);
    const folds = clip(
      id,
      shape,
      `<path d="M-112 46Q-80 30 -84 -6M112 46Q80 30 84 -6" stroke="${shade(color, 0.2)}" stroke-width="7" stroke-linecap="round" fill="none"/>`,
    );
    const front =
      folds +
      `<path d="M-17 76Q-6 56 2 28Q10 56 18 76Z" fill="${horn}" stroke="${horn}" stroke-width="5" stroke-linejoin="round"/>`;
    return { back: ear(at(-128, 1), -1) + ear(at(-52, 1), 1), front };
  },
  elang({ shape, id }) {
    const at = outline(shape);
    const top = at(-90, 0.88);
    const crest = (dx: number, height: number, lean: number) => {
      const tip: Point = [top[0] + dx + lean, top[1] - height];
      return `${feather([top[0] + dx, top[1] + 10], tip, lean * 0.2, "#2b2420", 11, "#7a6450")}<circle cx="${tip[0]}" cy="${tip[1]}" r="5" fill="#f2efe8"/>`;
    };
    const front =
      clip(id, shape, `<ellipse cx="0" cy="118" rx="74" ry="48" fill="#ecd9b6"/>`) +
      `<path d="M-14 34H14Q14 58 0 66Q2 50 -14 48Z" fill="#3b3836"/><path d="M-14 34H14V41H-14Z" fill="#f2c230"/>`;
    return { back: crest(-8, 50, -10) + crest(8, 56, 10), front };
  },
  maleo({ shape, id }) {
    const at = outline(shape);
    const [x, y] = at(-90, 0.86);
    const casque = `<path d="M${x - 24} ${y + 20}Q${x - 22} ${y - 34} ${x + 4} ${y - 34}Q${x + 24} ${y - 30} ${x + 22} ${y + 20}Z" fill="#4b4b56" stroke="#6e6e7a" stroke-width="3"/>`;
    const front = clip(id, shape, `<ellipse cx="0" cy="112" rx="78" ry="42" fill="#f1b0a2"/>`) + beak(38, 22, 20, "#e4683a");
    return { back: casque, front };
  },
};

let clipCounter = 0;

export function faunaLayers(fauna: FaunaId, shape: string, color: string): FaunaLayers {
  clipCounter += 1;
  return DRAW[fauna]({ shape, color, id: `fauna-clip-${clipCounter}` });
}

export const FAUNA_VIEWBOX = "-158 -158 316 316";

export function faunaSvg(part: string, zoom = 1): string {
  const half = round(158 * zoom);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-half} ${-half} ${half * 2} ${half * 2}">${part}</svg>`;
}
