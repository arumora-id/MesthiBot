import { Button } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import { For } from "solid-js";

export const BROWSER_PREVIEW_WIDTHS = [390, 768, 1280] as const;
export type BrowserPreviewWidth = (typeof BROWSER_PREVIEW_WIDTHS)[number] | null;

export interface BrowserWidthPickerProps {
  value: BrowserPreviewWidth;
  available: number;
  onChange: (value: BrowserPreviewWidth) => void;
}

export function BrowserWidthPicker(props: BrowserWidthPickerProps) {
  const { t } = useText();
  return (
    <fieldset class="browser-width-picker" aria-label={t("browser.previewWidth.label")}>
      <Button
        variant="ghost"
        size="xs"
        aria-pressed={props.value === null ? "true" : "false"}
        onClick={() => props.onChange(null)}
      >
        {t("browser.previewWidth.full")}
      </Button>
      <For each={BROWSER_PREVIEW_WIDTHS}>
        {(width) => (
          <Button
            variant="ghost"
            size="xs"
            aria-pressed={props.value === width ? "true" : "false"}
            disabled={width > props.available}
            title={width > props.available ? t("browser.previewWidth.tooWide") : undefined}
            onClick={() => props.onChange(width)}
          >
            {String(width)}
          </Button>
        )}
      </For>
    </fieldset>
  );
}
