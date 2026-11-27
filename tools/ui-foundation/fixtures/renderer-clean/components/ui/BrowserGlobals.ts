// window.mesthibot belongs in the application adapter.
export const documentation = "window.mesthibot";
export const viewport = () => window.innerWidth;
export const platformAction = (props: { mesthibot: () => void }) => props.mesthibot();
