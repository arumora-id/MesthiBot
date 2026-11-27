import { version } from "../../../../package.json";
import channelScreenshot from "../content/guides/media/mesthibot-101/a-channel.webp";
import { MESTHIBOT_SITE_URL, mesthiBotSoftwareApplication } from "./site-metadata";

export const MESTHIBOT_SOFTWARE_APPLICATION = mesthiBotSoftwareApplication({
  version,
  screenshot: new URL(channelScreenshot, MESTHIBOT_SITE_URL).toString(),
});
