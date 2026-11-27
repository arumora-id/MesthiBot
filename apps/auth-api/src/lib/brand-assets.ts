import { APP_LOGO_SIZE, appLogoSvgMarkup } from "@mesthibot/brand/app-logo-shape";
import { WORDMARK_FONT_SIZE, WORDMARK_TEXT, WORDMARK_WIDTH } from "@mesthibot/brand/wordmark-shape";
import { BRAND_ROUTE } from "./brand-page";

export const BRAND_ZIP_FILE = "mesthibot-brand.zip";

type IconColor = "orange" | "white" | "black";
type IconShape = "rounded" | "square";
type Ink = "dark" | "light";
export type BrandSpace = "tight" | "safe";

const FILL: Record<IconColor, string> = { orange: "#ff9a3d", white: "#ffffff", black: "#040007" };
const EYE: Record<IconColor, string> = { orange: "#040007", white: "#040007", black: "#ffffff" };
const INK: Record<Ink, string> = { dark: "#040007", light: "#ffffff" };
const COLOR_NAME: Record<IconColor, string> = { orange: "Orange", white: "White", black: "Black" };

export interface BrandAsset {
  readonly file: string;
  readonly label: string;
  readonly svg: string;
  readonly width: number;
  readonly height: number;
  readonly surface: "dark" | "light";
}

const LOCKUP_GAP = 84;
const LOCKUP_BASELINE = 195;
const CLEAR_SPACE = APP_LOGO_SIZE / 2;

function mark(color: IconColor, shape: IconShape, x: number, y: number): string {
  if (shape === "rounded") {
    return `<g transform="translate(${x} ${y})">${appLogoSvgMarkup(FILL[color], EYE[color])}</g>`;
  }
  return [
    `<g transform="translate(${x} ${y})">`,
    `<rect width="${APP_LOGO_SIZE}" height="${APP_LOGO_SIZE}" fill="${FILL[color]}"/>`,
    appLogoSvgMarkup(EYE[color], FILL[color]),
    "</g>",
  ].join("");
}

function wordmark(ink: Ink, x: number, y: number): string {
  return [
    `<text x="${x}" y="${y}" fill="${INK[ink]}" font-family="Inter, 'Helvetica Neue', Arial, sans-serif"`,
    ` font-size="${WORDMARK_FONT_SIZE}" font-weight="600" textLength="${WORDMARK_WIDTH}" lengthAdjust="spacingAndGlyphs">`,
    `${WORDMARK_TEXT}</text>`,
  ].join("");
}

function svgDocument(width: number, height: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
}

function iconAsset(color: IconColor, shape: IconShape): BrandAsset {
  return {
    file: shape === "rounded" ? `mesthibot-icon-${color}` : `mesthibot-icon-square-${color}`,
    label: shape === "rounded" ? `${COLOR_NAME[color]} icon` : `${COLOR_NAME[color]} square`,
    svg: svgDocument(APP_LOGO_SIZE, APP_LOGO_SIZE, mark(color, shape, 0, 0)),
    width: APP_LOGO_SIZE,
    height: APP_LOGO_SIZE,
    surface: color === "black" ? "light" : "dark",
  };
}

function lockupAsset(color: IconColor, ink: Ink, space: BrandSpace): BrandAsset {
  const pad = space === "safe" ? CLEAR_SPACE : 0;
  const width = APP_LOGO_SIZE + LOCKUP_GAP + WORDMARK_WIDTH + pad * 2;
  const height = APP_LOGO_SIZE + pad * 2;
  return {
    file: `mesthibot-logo-${color}-${ink}${space === "safe" ? "-clear-space" : ""}`,
    label: `${COLOR_NAME[color]} icon, ${ink} name`,
    svg: svgDocument(
      width,
      height,
      mark(color, "rounded", pad, pad) + wordmark(ink, pad + APP_LOGO_SIZE + LOCKUP_GAP, pad + LOCKUP_BASELINE),
    ),
    width,
    height,
    surface: ink === "dark" ? "light" : "dark",
  };
}

export const BRAND_ICON = iconAsset("orange", "rounded");

export const BRAND_ICONS: readonly BrandAsset[] = [
  BRAND_ICON,
  iconAsset("white", "rounded"),
  iconAsset("black", "rounded"),
];

export const BRAND_SQUARES: readonly BrandAsset[] = [
  iconAsset("orange", "square"),
  iconAsset("white", "square"),
  iconAsset("black", "square"),
];

const LOCKUP_STYLES: readonly (readonly [IconColor, Ink])[] = [
  ["orange", "dark"],
  ["orange", "light"],
  ["white", "light"],
  ["black", "dark"],
];

export const BRAND_LOCKUPS: Record<BrandSpace, readonly BrandAsset[]> = {
  tight: LOCKUP_STYLES.map(([color, ink]) => lockupAsset(color, ink, "tight")),
  safe: LOCKUP_STYLES.map(([color, ink]) => lockupAsset(color, ink, "safe")),
};

export const BRAND_LOCKUP = lockupAsset("orange", "dark", "tight");

export const BRAND_ASSETS: readonly BrandAsset[] = [
  ...BRAND_ICONS,
  ...BRAND_SQUARES,
  ...BRAND_LOCKUPS.tight,
  ...BRAND_LOCKUPS.safe,
];

export function brandAssetPath(asset: BrandAsset): `${typeof BRAND_ROUTE}/${string}.svg` {
  return `${BRAND_ROUTE}/${asset.file}.svg`;
}

export function findBrandAsset(fileName: string): BrandAsset | undefined {
  return BRAND_ASSETS.find((asset) => `${asset.file}.svg` === fileName);
}

export function brandPngWidth(asset: BrandAsset): 1024 | 2048 {
  return asset.width === asset.height ? 1024 : 2048;
}
