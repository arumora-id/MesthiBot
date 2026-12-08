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
