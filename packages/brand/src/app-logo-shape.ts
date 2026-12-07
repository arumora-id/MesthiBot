export const APP_LOGO_SIZE = 240;

export const APP_LOGO_CLOUD_PATH =
  "M71.83 47.79A13 19 -32 1 1 91.97 80.01A13 19 -32 1 1 71.83 47.79ZM161.27 45.29A13 19 32 1 1 141.13 77.51A13 19 32 1 1 161.27 45.29ZM72 187A40 40 0 0 1 64.01 107.81A54 54 0 0 1 170.84 95.86A46 46 0 0 1 162 187Z";

export const APP_LOGO_HORN_PATH = "M103 187C112 178 116 166 118 147C122 166 127 178 135 187Z";

export const APP_LOGO_EYES = {
  left: { cx: 96, cy: 133, rx: 10, ry: 14 },
  right: { cx: 140, cy: 133, rx: 10, ry: 14 },
} as const;

export type AppLogoEye = (typeof APP_LOGO_EYES)[keyof typeof APP_LOGO_EYES];

export function appLogoEyePath(eye: AppLogoEye): string {
  const { cx, cy, rx, ry } = eye;
  return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
}

export function appLogoSvgMarkup(fill: string, eye: string): string {
  return [
    `<path d="${APP_LOGO_CLOUD_PATH}" fill="${fill}"/>`,
    `<ellipse cx="${APP_LOGO_EYES.left.cx}" cy="${APP_LOGO_EYES.left.cy}" rx="${APP_LOGO_EYES.left.rx}" ry="${APP_LOGO_EYES.left.ry}" fill="${eye}"/>`,
    `<ellipse cx="${APP_LOGO_EYES.right.cx}" cy="${APP_LOGO_EYES.right.cy}" rx="${APP_LOGO_EYES.right.rx}" ry="${APP_LOGO_EYES.right.ry}" fill="${eye}"/>`,
    `<path d="${APP_LOGO_HORN_PATH}" fill="${eye}"/>`,
  ].join("");
}
