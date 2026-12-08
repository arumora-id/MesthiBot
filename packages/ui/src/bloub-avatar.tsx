import { bloubAvatarProfile } from "@mesthibot/brand/bloub-avatar";
import { faunaForSeed } from "@mesthibot/brand/fauna";
import { faunaAvatarDocument, faunaFaceForExpression } from "@mesthibot/brand/fauna-avatar";
import type { AvatarColor, AvatarHue } from "@mesthibot/contracts/ipc";

export type AvatarMotion = "hover" | "always" | "idle";
export {
  AVATAR_COLOR_CHOICES,
  AVATAR_EXPRESSIONS,
  AVATAR_HUE_CHOICES,
  AVATAR_STYLES,
  type AvatarColorChoice,
  type AvatarStyle,
  avatarDefaultSeed,
  avatarHeadColor,
  avatarHueForColor,
  avatarHueSwatch,
  avatarSeedForFace,
  avatarStyleForSeed,
  type BloubAvatarProfile,
  bloubAvatarProfile,
  isAvatarColorChoice,
  SUPPORTED_AVATAR_SILHOUETTES,
  type SupportedAvatarSilhouetteId,
} from "@mesthibot/brand/bloub-avatar";
export {
  type AvatarMood,
  avatarMoodIsBusy,
  avatarMoodPresentation,
  SHAPE_SAFE_STATES,
  type ShapeSafeStateId,
} from "@mesthibot/brand/bloub-avatar-motion";

export function createStaticAvatarSvg(
  seed: string,
  hue: AvatarHue | null,
  color: AvatarColor | null = null,
): SVGSVGElement {
  const profile = bloubAvatarProfile(seed, hue, color);
  staticAvatarCounter += 1;
  const markup = faunaAvatarDocument({
    fauna: faunaForSeed(seed),
    shape: profile.shape,
    face: faunaFaceForExpression(profile.expression),
    color: hue === null && color === null ? null : profile.color,
    id: `s${staticAvatarCounter}`,
  });
  const parsed = new DOMParser().parseFromString(markup, "image/svg+xml").documentElement;
  const svg = document.importNode(parsed, true);
  if (!(svg instanceof SVGSVGElement)) throw new Error("The animal avatar did not render as SVG.");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  return svg;
}

let staticAvatarCounter = 0;
