import type { AvatarColor, AvatarHue } from "@mesthibot/contracts/ipc";
import { AVATAR_HUE_CHOICES, avatarSeedForFace, avatarStyleForSeed, bloubAvatarProfile } from "./bloub-avatar";
import { FAUNA, type FaunaId, faunaSeedBase } from "./fauna";

export interface FaunaShuffleAgent {
  id: string;
  avatarSeed: string;
  avatarColor?: AvatarColor | null | undefined;
  avatarUrl: string | null;
}

export interface FaunaShuffleUpdate {
  agentId: string;
  fauna: FaunaId;
  avatarSeed: string;
  avatarHue: AvatarHue | null;
  avatarColor?: null;
}

function shuffled<T>(values: readonly T[], random: () => number): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const value = result[index];
    const swap = result[other];
    if (value === undefined || swap === undefined) continue;
    result[index] = swap;
    result[other] = value;
  }
  return result;
}

export function shuffleFaunaForAgents(
  agents: readonly FaunaShuffleAgent[],
  random: () => number = Math.random,
): FaunaShuffleUpdate[] {
  const animals = shuffled(
    FAUNA.map((entry) => entry.id),
    random,
  );
  const hues = shuffled(
    AVATAR_HUE_CHOICES.map((choice) => choice.hue),
    random,
  );
  return agents
    .filter((agent) => agent.avatarUrl === null)
    .flatMap((agent, index) => {
      const fauna = animals[index % animals.length];
      if (fauna === undefined) return [];
      const round = Math.floor(index / animals.length);
      const face = bloubAvatarProfile(agent.avatarSeed, null);
      const avatarSeed = avatarSeedForFace(
        faunaSeedBase(agent.id, fauna),
        { shape: face.shape, expression: face.expression },
        avatarStyleForSeed(agent.avatarSeed),
      );
      const avatarHue = round === 0 ? null : (hues[(index - animals.length) % hues.length] ?? null);
      const update: FaunaShuffleUpdate = { agentId: agent.id, fauna, avatarSeed, avatarHue };
      if (agent.avatarColor) update.avatarColor = null;
      return [update];
    });
}
