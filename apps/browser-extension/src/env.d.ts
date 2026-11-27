interface ImportMetaEnv {
  readonly VITE_MESTHIBOT_API_URL: string;
  readonly VITE_MESTHIBOT_WEB_URL: string;
  readonly VITE_MESTHIBOT_X_RULES_URL: string;
  readonly VITE_MESTHIBOT_ANALYTICS_URL: string;
}

declare const __MESTHIBOT_X_NOTES__: boolean;

declare var mesthibotRefs: Map<string, WeakRef<Element>> | undefined;
