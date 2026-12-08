import type { AvatarMood } from "@mesthibot/brand/bloub-avatar-motion";
import { type FaunaId, faunaForSeed } from "@mesthibot/brand/fauna";
import {
  FAUNA_AVATAR_VIEWBOX,
  type FaunaFace,
  faunaAvatarSvg,
  faunaFaceForExpression,
} from "@mesthibot/brand/fauna-avatar";
import type { AgentStepActivity, AvatarColor, AvatarHue } from "@mesthibot/contracts/ipc";
import { prefersReducedMotion } from "@mesthibot/ui/utils";
import type { ExpressionId } from "@norbert_bodziony/bloub";
import type { PlushTransition } from "@norbert_bodziony/bloub/plush";
import { createEffect, createMemo, createSignal, onSettled, Show } from "solid-js";
import { useAmbientMotion } from "../../ambient-motion";
import { type AvatarMotion, bloubAvatarProfile, type SupportedAvatarSilhouetteId } from "../../bloub-avatar";
import type { AgentProfile } from "../../data";
import { documentStillFaces } from "../../document-rendering";
import "./fauna-avatar.css";

const PHOTO_BREATHE = "0.03";

const PLUSH_MOODS_BUSY: ReadonlySet<AvatarMood> = new Set(["working", "connecting"]);

const HOVER_GROUP = "[data-avatar-hover], button, a, [role='button'], [role='link'], [role='menuitem']";

interface AgentAvatarProps {
  agent?: Pick<AgentProfile, "avatarSeed" | "avatarHue" | "avatarColor" | "avatarUrl"> | undefined;
  seed?: string | undefined;
  hue?: AvatarHue | null;
  color?: AvatarColor | null | undefined;
  url?: string | null | undefined;
  motion?: AvatarMotion;
  mood?: AvatarMood;
  animationOffset?: number;
  shape?: SupportedAvatarSilhouetteId;
  expression?: ExpressionId;
  fauna?: FaunaId | undefined;
  transition?: PlushTransition;
  followPointer?: boolean;
  workingFaces?: boolean;
  activity?: AgentStepActivity | null | undefined;
  eyeScale?: number;
  class?: string;
  style?: Record<string, string>;
}

export function AgentAvatar(props: AgentAvatarProps) {
  const seed = createMemo(() => props.seed ?? props.agent?.avatarSeed ?? "agent");
  const hue = createMemo(() => (props.hue !== undefined ? props.hue : (props.agent?.avatarHue ?? null)));
  const color = createMemo(() =>
    props.color !== undefined || props.hue !== undefined ? (props.color ?? null) : (props.agent?.avatarColor ?? null),
  );
  const motion = () => props.motion ?? "hover";
  const url = createMemo(() => (props.url !== undefined ? props.url : (props.agent?.avatarUrl ?? null)));
  const mood = (): AvatarMood => props.mood ?? "idle";
  const [imageFailed, setImageFailed] = createSignal(false);
  createEffect(
    () => url(),
    () => {
      setImageFailed(false);
    },
  );
  const className = () => `agent-avatar agent-avatar-motion-${motion()} ${props.class ?? ""}`;
  const ambientMotion = useAmbientMotion();
  const breathe = () => (PLUSH_MOODS_BUSY.has(mood()) && ambientMotion() ? PHOTO_BREATHE : undefined);
  const photoStyle = (): Record<string, string> => {
    const amount = breathe();
    return amount ? { ...props.style, "--agent-avatar-breathe": amount } : { ...props.style };
  };
  return (
    <Show
      when={url() && !imageFailed()}
      fallback={
        <GeneratedAvatar
          seed={seed()}
          hue={hue()}
          color={color()}
          motion={motion()}
          mood={mood()}
          animationOffset={props.animationOffset}
          shape={props.shape}
          expression={props.expression}
          fauna={props.fauna}
          transition={props.transition ?? "pop"}
          followPointer={props.followPointer === true}
          workingFaces={props.workingFaces === true}
          activity={props.activity ?? null}
          eyeScale={props.eyeScale}
          class={className()}
          style={props.style}
        />
      }
    >
      <span
        class={`${className()} agent-avatar-custom`}
        style={photoStyle()}
        data-avatar="image"
        data-mood={mood()}
        data-breathe={breathe()}
        aria-hidden="true"
      >
        <AvatarImage url={url()} onFailed={() => setImageFailed(true)} />
      </span>
    </Show>
  );
}

function AvatarImage(props: { url: string | null; onFailed: () => void }) {
  return <img src={props.url ?? ""} alt="" draggable={false} onError={() => props.onFailed()} />;
}

let avatarCounter = 0;

const MOOD_FACES: Readonly<Record<AvatarMood, FaunaFace | null>> = {
  idle: null,
  working: "think",
  connecting: "think",
  waiting: "wide",
  failed: "sad",
  responded: "happy",
  asleep: "blink",
};

function GeneratedAvatar(props: {
  seed: string;
  hue: AvatarHue | null;
  color: AvatarColor | null;
  motion: AvatarMotion;
  mood: AvatarMood;
  animationOffset?: number | undefined;
  shape?: SupportedAvatarSilhouetteId | undefined;
  expression?: ExpressionId | undefined;
  fauna?: FaunaId | undefined;
  transition: PlushTransition;
  followPointer: boolean;
  workingFaces: boolean;
  activity: AgentStepActivity | null;
  eyeScale?: number | undefined;
  class: string;
  style?: Record<string, string> | undefined;
}) {
  let element: HTMLSpanElement | undefined;
  avatarCounter += 1;
  const id = `a${avatarCounter}`;
  const [hovered, setHovered] = createSignal(false);
  const [prefersReduced, setPrefersReduced] = createSignal(prefersReducedMotion());
  const ambientMotion = useAmbientMotion();
  const profile = createMemo(() => bloubAvatarProfile(props.seed, props.hue, props.color));
  const face = createMemo((): FaunaFace => {
    const moodFace = MOOD_FACES[props.mood];
    if (moodFace) return moodFace;
    if (hovered() && props.expression === undefined && props.shape === undefined) return "happy";
    return faunaFaceForExpression(props.expression ?? profile().expression);
  });
  const markup = createMemo(() =>
    faunaAvatarSvg({
      fauna: props.fauna ?? faunaForSeed(props.seed),
      shape: props.shape ?? profile().shape,
      face: face(),
      color: props.hue === null && props.color === null ? null : profile().color,
      id,
    }),
  );
  const animated = () => ambientMotion() && !prefersReduced() && !documentStillFaces();
  const phase = () => `${-(props.animationOffset ?? avatarAnimationPhase(props.seed))}s`;

  onSettled(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const syncReducedMotion = () => setPrefersReduced(media?.matches ?? false);
    syncReducedMotion();
    media?.addEventListener?.("change", syncReducedMotion);
    const group = element?.closest<HTMLElement>(`${HOVER_GROUP}, [tabindex]`);
    const interactionTarget = group?.matches(HOVER_GROUP) ? group : element;
    const start = () => setHovered(true);
    const stop = () => setHovered(false);
    interactionTarget?.addEventListener("pointerenter", start);
    interactionTarget?.addEventListener("pointerleave", stop);
    return () => {
      media?.removeEventListener?.("change", syncReducedMotion);
      interactionTarget?.removeEventListener("pointerenter", start);
      interactionTarget?.removeEventListener("pointerleave", stop);
    };
  });

  return (
    <span
      ref={element}
      class={`${props.class} agent-avatar-bloub agent-avatar-fauna`}
      style={props.style}
      data-avatar="generated"
      data-mood={props.mood}
      data-animate={animated() ? "true" : undefined}
      aria-hidden="true"
    >
      <svg
        class="fauna-avatar-svg"
        viewBox={FAUNA_AVATAR_VIEWBOX}
        style={{ "--fauna-phase": phase() }}
        aria-hidden="true"
        innerHTML={markup()}
      />
    </span>
  );
}

function avatarAnimationPhase(seed: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return ((hash >>> 0) / 0x100000000) * 1.4;
}
