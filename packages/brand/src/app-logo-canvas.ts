import { APP_LOGO_CLOUD_PATH, APP_LOGO_EYES, APP_LOGO_HORN_PATH } from "./app-logo-shape";

export function drawAppLogo(context: CanvasRenderingContext2D, fill: string, eye: string): void {
  context.fillStyle = fill;
  context.fill(new Path2D(APP_LOGO_CLOUD_PATH));
  context.fillStyle = eye;
  for (const shape of [APP_LOGO_EYES.left, APP_LOGO_EYES.right]) {
    context.beginPath();
    context.ellipse(shape.cx, shape.cy, shape.rx, shape.ry, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.fill(new Path2D(APP_LOGO_HORN_PATH));
}
