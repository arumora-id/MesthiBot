import { mixHex, SHAPE_BY_ID } from "@norbert_bodziony/bloub";
import type { FaunaId } from "./fauna";

export type FaunaFace = "calm" | "happy" | "blink" | "wide" | "think" | "sad" | "angry";

export interface FaunaAvatarInput {
  fauna: FaunaId;
  shape: string;
  face: FaunaFace;
  color?: string | null;
  id: string;
}

type Point = readonly [number, number];

interface EyeSpec {
  fill: string;
  rx: number;
  ry: number;
  gap: number;
  y: number;
  pupil?: number;
  patch?: string;
}

const RADIUS = 100;
const STEPS = 64;
const TAU = Math.PI * 2;
const INK = "#1b1b1b";

export const FAUNA_AVATAR_VIEWBOX = "-158 -158 316 316";

export const FAUNA_COLORS: Readonly<Record<FaunaId, string>> = {
  komodo: "#7b8656",
  orangutan: "#c55a22",
  tarsius: "#a88b6b",
  jalak: "#f2f1ec",
  cendrawasih: "#6e3a1f",
  anoa: "#54443a",
  babirusa: "#8a817b",
  badak: "#8c9297",
  elang: "#8a5627",
  maleo: "#2e2e36",
};

const FACES: Readonly<Record<string, FaunaFace>> = {
  neutre: "calm",
  attentif: "think",
  surpris: "wide",
  excite: "happy",
  heureux: "happy",
  hilare: "happy",
  colere: "angry",
  triste: "sad",
  effraye: "wide",
  mefiant: "angry",
  confus: "think",
  curieux: "think",
  fier: "happy",
  timide: "blink",
  blase: "blink",
  somnolent: "blink",
};

export function faunaFaceForExpression(expression: string | null | undefined): FaunaFace {
  return (expression && FACES[expression]) || "calm";
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function outline(shape: string): (degrees: number, factor?: number) => Point {
  const radii = SHAPE_BY_ID.get(shape)?.radii ?? [];
  return (degrees, factor = 1) => {
    const angle = ((((degrees * Math.PI) / 180) % TAU) + TAU) % TAU;
    const position = (angle / TAU) * STEPS;
    const low = Math.floor(position) % STEPS;
    const high = (low + 1) % STEPS;
    const t = position - Math.floor(position);
    const r = ((radii[low] ?? 1) * (1 - t) + (radii[high] ?? 1) * t) * RADIUS * factor;
    return [round(Math.cos(angle) * r), round(Math.sin(angle) * r)];
  };
}

function bodyPath(shape: string, factor = 1): string {
  const at = outline(shape);
  const points: string[] = [];
  for (let step = 0; step < STEPS; step += 1) {
    const [x, y] = at((step / STEPS) * 360, factor);
    points.push(`${step === 0 ? "M" : "L"}${x} ${y}`);
  }
  return `${points.join("")}Z`;
}

function shade(color: string, amount: number): string {
  return mixHex(color, "#000000", amount);
}

function tint(color: string, amount: number): string {
  return mixHex(color, "#ffffff", amount);
}

function feather(from: Point, to: Point, bend: number, color: string, width: number, edge?: string): string {
  const mid: Point = [(from[0] + to[0]) / 2 + bend, (from[1] + to[1]) / 2];
  const d = `M${from[0]} ${from[1]}Q${round(mid[0])} ${round(mid[1])} ${to[0]} ${to[1]}`;
  const under = edge
    ? `<path d="${d}" stroke="${edge}" stroke-width="${width + 4}" stroke-linecap="round" fill="none"/>`
    : "";
  return `${under}<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none"/>`;
}

function eyes(spec: EyeSpec, face: FaunaFace): string {
  const { fill, rx, ry, gap, y, pupil } = spec;
  let out = "";
  for (const side of [-1, 1]) {
    const x = side * gap;
    if (spec.patch) out += `<ellipse cx="${x}" cy="${y}" rx="${rx + 12}" ry="${ry + 9}" fill="${spec.patch}"/>`;
    if (face === "happy") {
      out += `<path d="M${x - rx} ${y + 5}Q${x} ${y - ry - 2} ${x + rx} ${y + 5}" fill="none" stroke="${pupil ? INK : fill}" stroke-width="8" stroke-linecap="round"/>`;
      continue;
    }
    if (face === "blink") {
      out += `<path d="M${x - rx} ${y + 2}Q${x} ${y + 8} ${x + rx} ${y + 2}" fill="none" stroke="${pupil ? INK : fill}" stroke-width="8" stroke-linecap="round"/>`;
      continue;
    }
    const grow = face === "wide" ? 1.18 : 1;
    const lookX = face === "think" ? 5 : 0;
    const lookY = face === "think" ? -6 : 0;
    out += `<g data-fauna-part="eye"><ellipse cx="${x}" cy="${y}" rx="${round(rx * grow)}" ry="${round(ry * grow)}" fill="${fill}"/>`;
    if (pupil) out += `<circle cx="${x + lookX}" cy="${y + lookY}" r="${round(pupil * grow)}" fill="#141008"/>`;
    const shineX = x + lookX - rx * 0.35;
    const shineY = y + lookY - ry * 0.4;
    out += `<circle cx="${round(shineX)}" cy="${round(shineY)}" r="${round(Math.max(3.5, rx * 0.3))}" fill="#ffffff" opacity=".9"/></g>`;
    if (face === "sad")
      out += `<path d="M${x - rx} ${y - ry - 8}L${x + rx} ${y - ry - 8}" stroke="${INK}" stroke-width="6" stroke-linecap="round" transform="rotate(${side * -16} ${x} ${y - ry - 8})"/>`;
    if (face === "angry")
      out += `<path d="M${x - rx} ${y - ry - 8}L${x + rx} ${y - ry - 8}" stroke="${INK}" stroke-width="7" stroke-linecap="round" transform="rotate(${side * 18} ${x} ${y - ry - 8})"/>`;
  }
  return out;
}

function mouth(y: number, width: number, color: string, face: FaunaFace): string {
  if (face === "sad")
    return `<path d="M${-width} ${y + 6}Q0 ${y - 6} ${width} ${y + 6}" stroke="${color}" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  if (face === "wide")
    return `<ellipse cx="0" cy="${y + 2}" rx="${round(width * 0.35)}" ry="${round(width * 0.4)}" fill="${color}"/>`;
  const depth = face === "happy" ? 16 : 8;
  return `<path d="M${-width} ${y}Q0 ${y + depth} ${width} ${y}" stroke="${color}" stroke-width="6" stroke-linecap="round" fill="none"/>`;
}

function beak(y: number, width: number, height: number, color: string): string {
  return `<path d="M${-width / 2} ${y}H${width / 2}L0 ${y + height}Z" fill="${color}" stroke="${color}" stroke-width="6" stroke-linejoin="round"/>`;
}

interface Parts {
  back: string;
  clipped: string;
  front: string;
  stroke?: string;
}

type Draw = (shape: string, color: string, face: FaunaFace) => Parts;

const DRAW: Readonly<Record<FaunaId, Draw>> = {
  komodo(shape, color, face) {
    const at = outline(shape);
    const by = at(90, 0.9)[1];
    let dots = "";
    for (let y = -110; y <= 110; y += 22) {
      if (y > -64 && y < 50) continue;
      for (let x = -110 + (y % 44 === 0 ? 0 : 11); x <= 110; x += 22) dots += `<circle cx="${x}" cy="${y}" r="4.5"/>`;
    }
    const tip = Math.min(74, by);
    const tongue =
      face === "happy" || face === "think"
        ? `<path d="M0 40V${tip - 10}M0 ${tip - 10}L-9 ${tip}M0 ${tip - 10}L9 ${tip}" stroke="#f0bf3a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
        : "";
    const dark = shade(color, 0.35);
    return {
      back: "",
      clipped: `<g fill="#000" opacity=".13">${dots}</g>`,
      front:
        `<path d="M-58 -42Q-36 -56 -14 -42M14 -42Q36 -56 58 -42" stroke="${dark}" stroke-width="9" stroke-linecap="round" fill="none"/>` +
        eyes({ fill: "#2a2a14", rx: 12, ry: 16, gap: 36, y: -14 }, face) +
        `<circle cx="-10" cy="16" r="3.6" fill="${dark}"/><circle cx="10" cy="16" r="3.6" fill="${dark}"/>` +
        mouth(34, 36, dark, face) +
        tongue,
    };
  },
  orangutan(shape, color, face) {
    const at = outline(shape);
    const top = at(-90, 0.9);
    const hair = shade(color, 0.18);
    const skin = tint(color, 0.45);
    const line = shade(color, 0.45);
    return {
      back: [
        feather([top[0] - 22, top[1] + 6], [top[0] - 34, top[1] - 26], -6, hair, 11),
        feather([top[0], top[1]], [top[0] + 4, top[1] - 34], -8, hair, 11),
        feather([top[0] + 22, top[1] + 6], [top[0] + 38, top[1] - 22], 6, hair, 11),
      ].join(""),
      clipped: `<ellipse cx="0" cy="8" rx="66" ry="60" fill="${skin}"/>`,
      front:
        eyes({ fill: "#2b1608", rx: 12, ry: 16, gap: 32, y: -10 }, face) +
        `<ellipse cx="-7" cy="16" rx="4" ry="5.5" fill="${line}"/><ellipse cx="7" cy="16" rx="4" ry="5.5" fill="${line}"/>` +
        mouth(36, 28, line, face),
    };
  },
  tarsius(shape, color, face) {
    const at = outline(shape);
    const ear = ([x, y]: Point) =>
      `<circle cx="${x}" cy="${y}" r="38" fill="${color}"/><circle cx="${x}" cy="${y}" r="23" fill="#ebb89b"/>`;
    const nose = shade(color, 0.5);
    return {
      back: ear(at(-132, 1.02)) + ear(at(-48, 1.02)),
      clipped: "",
      front:
        eyes({ fill: "#e3a63a", rx: 27, ry: 27, gap: 37, y: -12, pupil: 16 }, face) +
        `<path d="M-8 26H8L0 35Z" fill="${nose}" stroke="${nose}" stroke-width="4" stroke-linejoin="round"/>` +
        mouth(44, 10, nose, face),
    };
  },
  jalak(shape, color, face) {
    const at = outline(shape);
    const top = at(-90, 0.88);
    const white = tint(color, 0.2);
    const edge = shade(color, 0.18);
    const low = at(90)[1];
    return {
      back: [
        feather([top[0] - 18, top[1] + 8], [top[0] - 36, top[1] - 34], -4, white, 9, edge),
        feather([top[0] - 6, top[1] + 4], [top[0] - 10, top[1] - 46], -6, white, 9, edge),
        feather([top[0] + 8, top[1] + 4], [top[0] + 14, top[1] - 44], 6, white, 9, edge),
        feather([top[0] + 20, top[1] + 8], [top[0] + 40, top[1] - 30], 4, white, 9, edge),
      ].join(""),
      clipped: `<ellipse cx="-96" cy="${round(low * 0.72)}" rx="38" ry="26" fill="#1c1c1c"/><ellipse cx="96" cy="${round(low * 0.72)}" rx="38" ry="26" fill="#1c1c1c"/>`,
      front:
        eyes({ fill: "#151515", rx: 12, ry: 15, gap: 35, y: -10, patch: "#2f7de1" }, face) +
        beak(16, 26, 22, "#e7bf4e"),
      stroke: edge,
    };
  },
  cendrawasih(shape, _color, face) {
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
    const topY = at(-90)[1];
    return {
      back: fan(-1) + fan(1),
      clipped: `<ellipse cx="0" cy="${round(topY - 6)}" rx="110" ry="48" fill="#f2c230"/><ellipse cx="0" cy="${round(at(90)[1] * 0.98)}" rx="64" ry="40" fill="#1f9d6b"/>`,
      front: eyes({ fill: "#fff4d8", rx: 13, ry: 16, gap: 34, y: -6, pupil: 8.5 }, face) + beak(16, 18, 16, "#a9bdd2"),
    };
  },
  anoa(shape, color, face) {
    const at = outline(shape);
    const hornColor = "#8e7b69";
    const horn = ([x, y]: Point, side: number) =>
      `<path d="M${x - side * 12} ${y + 14}L${round(x + side * 20)} ${y - 48}L${x + side * 14} ${y + 16}Z" fill="${hornColor}" stroke="${hornColor}" stroke-width="6" stroke-linejoin="round"/>`;
    const ear = ([x, y]: Point, side: number) =>
      `<ellipse cx="${x}" cy="${y}" rx="26" ry="11" fill="${shade(color, 0.12)}" transform="rotate(${side * 18} ${x} ${y})"/>`;
    const muzzle = tint(color, 0.2);
    return {
      back: horn(at(-118, 0.86), -1) + horn(at(-62, 0.86), 1) + ear(at(-158, 1.06), -1) + ear(at(-22, 1.06), 1),
      clipped: "",
      front:
        eyes({ fill: "#fff4e6", rx: 13, ry: 16, gap: 36, y: -14, pupil: 8.5 }, face) +
        `<ellipse cx="-46" cy="18" rx="10" ry="7" fill="#efe4d4"/><ellipse cx="46" cy="18" rx="10" ry="7" fill="#efe4d4"/>` +
        `<ellipse cx="0" cy="34" rx="30" ry="20" fill="${muzzle}"/>` +
        `<circle cx="-10" cy="31" r="4" fill="${shade(color, 0.6)}"/><circle cx="10" cy="31" r="4" fill="${shade(color, 0.6)}"/>`,
    };
  },
  babirusa(shape, color, face) {
    const at = outline(shape);
    const ear = ([x, y]: Point, side: number) =>
      `<path d="M${x - side * 16} ${y + 10}L${x + side * 6} ${y - 30}L${x + side * 20} ${y + 14}Z" fill="${color}" stroke="${color}" stroke-width="6" stroke-linejoin="round"/>`;
    const snout = tint(color, 0.32);
    const nostril = shade(color, 0.55);
    const tusk = (side: number) =>
      `<path d="M${side * 16} 24Q${side * 24} -30 ${side * 60} -48" stroke="#f3ead6" stroke-width="8" stroke-linecap="round" fill="none"/>`;
    return {
      back: ear(at(-124, 0.95), -1) + ear(at(-56, 0.95), 1),
      clipped: "",
      front:
        eyes({ fill: "#231d19", rx: 11, ry: 14, gap: 40, y: -12 }, face) +
        tusk(-1) +
        tusk(1) +
        `<ellipse cx="0" cy="36" rx="32" ry="22" fill="${snout}"/>` +
        `<ellipse cx="-11" cy="36" rx="5" ry="7" fill="${nostril}"/><ellipse cx="11" cy="36" rx="5" ry="7" fill="${nostril}"/>`,
    };
  },
  badak(shape, color, face) {
    const at = outline(shape);
    const ear = ([x, y]: Point, side: number) =>
      `<ellipse cx="${x}" cy="${y}" rx="13" ry="26" fill="${color}" transform="rotate(${side * 24} ${x} ${y})"/><ellipse cx="${x}" cy="${y}" rx="6" ry="15" fill="${shade(color, 0.25)}" transform="rotate(${side * 24} ${x} ${y})"/>`;
    const horn = shade(color, 0.35);
    return {
      back: ear(at(-128, 1), -1) + ear(at(-52, 1), 1),
      clipped: `<path d="M-112 46Q-80 30 -84 -6M112 46Q80 30 84 -6" stroke="${shade(color, 0.2)}" stroke-width="7" stroke-linecap="round" fill="none"/>`,
      front:
        eyes({ fill: "#1e2124", rx: 11, ry: 14, gap: 42, y: -16 }, face) +
        `<path d="M-15 30Q-2 12 2 -14Q10 12 17 30Z" fill="${horn}" stroke="${horn}" stroke-width="5" stroke-linejoin="round"/>` +
        mouth(46, 22, shade(color, 0.45), face),
    };
  },
  elang(shape, _color, face) {
    const at = outline(shape);
    const top = at(-90, 0.88);
    const crest = (dx: number, height: number, lean: number) => {
      const tip: Point = [top[0] + dx + lean, top[1] - height];
      return `${feather([top[0] + dx, top[1] + 12], tip, lean * 0.3, "#2b2420", 15, "#7a6450")}<circle cx="${tip[0]}" cy="${tip[1]}" r="7" fill="#f2efe8"/>`;
    };
    return {
      back: crest(-14, 44, -14) + crest(0, 54, 0) + crest(14, 44, 14),
      clipped: `<ellipse cx="0" cy="${round(at(90)[1] * 1.15)}" rx="76" ry="${round(at(90)[1] * 0.5)}" fill="#ecd9b6"/>`,
      front:
        `<path d="M-60 -38L-16 -28M60 -38L16 -28" stroke="#3a2412" stroke-width="8" stroke-linecap="round"/>` +
        eyes({ fill: "#f2c230", rx: 13, ry: 15, gap: 35, y: -12, pupil: 8 }, face) +
        `<path d="M-15 8H15Q15 34 0 42Q2 26 -15 24Z" fill="#3b3836"/><path d="M-15 8H15V16H-15Z" fill="#f2c230"/>`,
    };
  },
  maleo(shape, color, face) {
    const at = outline(shape);
    const [x, y] = at(-90, 0.86);
    const edge = tint(color, 0.18);
    return {
      back: `<path d="M${x - 24} ${y + 20}Q${x - 22} ${y - 34} ${x + 4} ${y - 34}Q${x + 24} ${y - 30} ${x + 22} ${y + 20}Z" fill="${tint(color, 0.12)}" stroke="${edge}" stroke-width="3"/>`,
      clipped: `<ellipse cx="0" cy="${round(at(90)[1] * 1.12)}" rx="80" ry="${round(at(90)[1] * 0.44)}" fill="#f1b0a2"/>`,
      front:
        `<ellipse cx="0" cy="-10" rx="64" ry="28" fill="#f0d985"/>` +
        eyes({ fill: "#1a1a1e", rx: 12, ry: 15, gap: 34, y: -10 }, face) +
        beak(16, 22, 20, "#e4683a"),
      stroke: edge,
    };
  },
};

export function faunaAvatarSvg(input: FaunaAvatarInput): string {
  const color = input.color || FAUNA_COLORS[input.fauna];
  const parts = DRAW[input.fauna](input.shape, color, input.face);
  const body = bodyPath(input.shape);
  const clipId = `fauna-${input.id}`;
  const stroke = parts.stroke ? ` stroke="${parts.stroke}" stroke-width="3"` : "";
  const clipped = parts.clipped
    ? `<defs><clipPath id="${clipId}"><path d="${body}"/></clipPath></defs><g clip-path="url(#${clipId})">${parts.clipped}</g>`
    : "";
  return `${parts.back}<path class="fauna-body" d="${body}" fill="${color}"${stroke}/>${clipped}<g class="fauna-face">${parts.front}</g>`;
}

export function faunaAvatarDocument(input: FaunaAvatarInput): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FAUNA_AVATAR_VIEWBOX}">${faunaAvatarSvg(input)}</svg>`;
}
