import { For } from "solid-js";
import ballLilac from "./assets/plush/ball-lilac.webp";
import ballMint from "./assets/plush/ball-mint.webp";
import ballPink from "./assets/plush/ball-pink.webp";
import bodyLilac from "./assets/plush/body-lilac.webp";
import eyeLeft from "./assets/plush/eye-left.webp";
import eyeRight from "./assets/plush/eye-right.webp";
import { cx } from "./utils";

export type PlushMascotFace = "idle" | "wide" | "wink" | "happy";

const BALLS = [ballLilac, ballMint, ballPink];

export function PlushMascot(props: { face?: PlushMascotFace; class?: string }) {
  return (
    <span class={cx("ui-plush-mascot", props.class)} data-face={props.face ?? "idle"} aria-hidden="true">
      <span class="ui-plush-body">
        <svg class="ui-plush-fauna" data-layer="back" viewBox="0 0 512 512" aria-hidden="true">
          <ellipse cx="118" cy="74" rx="44" ry="62" transform="rotate(-28 118 74)" class="ui-plush-fauna-ear" />
          <ellipse cx="118" cy="74" rx="22" ry="36" transform="rotate(-28 118 74)" class="ui-plush-fauna-ear-inner" />
          <ellipse cx="394" cy="74" rx="44" ry="62" transform="rotate(28 394 74)" class="ui-plush-fauna-ear" />
          <ellipse cx="394" cy="74" rx="22" ry="36" transform="rotate(28 394 74)" class="ui-plush-fauna-ear-inner" />
        </svg>
        <img class="ui-plush-body-image" src={bodyLilac} alt="" draggable={false} />
        <svg class="ui-plush-fauna" data-layer="front" viewBox="0 0 512 512" aria-hidden="true">
          <path d="M220 446C238 424 248 394 256 350C264 394 274 424 292 446Z" class="ui-plush-fauna-horn" />
        </svg>
        <span class="ui-plush-eyes">
          <img class="ui-plush-eye" data-side="left" src={eyeLeft} alt="" draggable={false} />
          <img class="ui-plush-eye" data-side="right" src={eyeRight} alt="" draggable={false} />
        </span>
      </span>
    </span>
  );
}

export interface PlushLoaderProps {
  size?: number;
  layout?: "row" | "stack";
  label?: string;
  class?: string;
}

export function PlushLoader(props: PlushLoaderProps) {
  return (
    <span
      class={cx("ui-plush-loader", props.class)}
      data-layout={props.layout ?? "row"}
      style={{ "--ui-plush-size": `${props.size ?? 32}px` }}
      role="status"
      aria-label={props.label}
      aria-hidden={props.label ? undefined : "true"}
    >
      <PlushMascot />
      <span class="ui-plush-balls" aria-hidden="true">
        <For each={BALLS}>{(src) => <img class="ui-plush-ball" src={src} alt="" draggable={false} />}</For>
      </span>
    </span>
  );
}
