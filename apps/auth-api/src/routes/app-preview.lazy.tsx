import { DEFAULT_APP_LANGUAGE } from "@mesthibot/contracts/app-language";
import { loadLocale, resolveLocale } from "@mesthibot/i18n";
import { createLazyFileRoute } from "@tanstack/solid-router";
import { createSignal, lazy, onSettled, Show } from "solid-js";
import { containPreviewScroll } from "../components/landing/contain-preview-scroll";

containPreviewScroll();

const MesthiBotPlayground = lazy(() =>
  Promise.all([
    import("@mesthibot/renderer-preview"),
    loadLocale(resolveLocale(DEFAULT_APP_LANGUAGE, navigator.language)).catch(() => undefined),
  ]).then(([module]) => ({ default: module.MesthiBotPlayground })),
);

export const Route = createLazyFileRoute("/app-preview")({ component: AppPreviewPage });

export function AppPreviewPage() {
  const [mounted, setMounted] = createSignal(false);
  onSettled(() => {
    setMounted(true);
  });

  return (
    <div id="root" class="mesthibot-playground-root" data-preview-variant="landing">
      <Show
        when={mounted()}
        fallback={<div class="mesthibot-playground-loading" role="status" aria-label="Loading MesthiBot preview" />}
      >
        <MesthiBotPlayground variant="landing" />
      </Show>
    </div>
  );
}
