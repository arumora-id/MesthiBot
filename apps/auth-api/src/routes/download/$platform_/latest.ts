import { createFileRoute } from "@tanstack/solid-router";
import { downloadArchitecture, isAvailableDownloadPlatform } from "../../../server/latest-download";

const DOWNLOAD_SITE = "https://download.mesthi.com/latest/";

function redirect(location: string): Response {
  return new Response(null, { status: 302, headers: { "cache-control": "no-store", location } });
}

export const Route = createFileRoute("/download/$platform_/latest")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (params.platform === "android") return redirect(`${DOWNLOAD_SITE}android`);
        if (!isAvailableDownloadPlatform(params.platform)) return new Response("Not found", { status: 404 });
        const architecture = downloadArchitecture(params.platform, new URL(request.url).searchParams.get("arch"));
        return redirect(`${DOWNLOAD_SITE}${params.platform}?arch=${architecture}`);
      },
    },
  },
});
