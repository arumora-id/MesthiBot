export const APP_LOGO_SIZE = 240;

export const APP_LOGO_CLOUD_PATH = "M72 187A40 40 0 0 1 64.01 107.81A54 54 0 0 1 170.84 95.86A46 46 0 0 1 162 187Z";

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
  ].join("");
}
