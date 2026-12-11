type ScrollBlock = "start" | "center" | "end" | "nearest";

function isScrollable(node: Element, axis: "x" | "y"): boolean {
  const overflow = getComputedStyle(node)[axis === "y" ? "overflowY" : "overflowX"];
  if (!/(auto|scroll|overlay)/.test(overflow)) return false;
  return axis === "y" ? node.scrollHeight > node.clientHeight : node.scrollWidth > node.clientWidth;
}

function offset(start: number, end: number, size: number, block: ScrollBlock): number {
  if (block === "start") return start;
  if (block === "end") return end - size;
  if (block === "center") return (start + end - size) / 2;
  if (start < 0 && end > size) return 0;
  if (start < 0) return start;
  if (end > size) return Math.min(start, end - size);
  return 0;
}

function options(arg: boolean | ScrollIntoViewOptions | undefined) {
  if (typeof arg === "object" && arg !== null) {
    return { block: arg.block ?? "start", inline: arg.inline ?? "nearest", behavior: arg.behavior ?? "auto" };
  }
  return { block: arg === false ? "end" : "start", inline: "nearest", behavior: "auto" } as const;
}

// The landing page shows the app in a same-origin iframe. A native scrollIntoView inside it also scrolls the
// landing page itself, so the visitor's page jumps whenever the demo selects a tab or a message. Inside that
// iframe, scrollIntoView only moves the scroll areas of the preview document.
export function containPreviewScroll(): void {
  if (typeof window === "undefined" || window.self === window.top) return;
  Element.prototype.scrollIntoView = function scrollIntoView(arg?: boolean | ScrollIntoViewOptions) {
    const { block, inline, behavior } = options(arg);
    const scrollBehavior: ScrollBehavior = behavior === "smooth" ? "smooth" : "instant";
    for (let node = this.parentElement; node; node = node.parentElement) {
      if (node === document.documentElement || node === document.body) break;
      const scrollY = isScrollable(node, "y");
      const scrollX = isScrollable(node, "x");
      if (!scrollY && !scrollX) continue;
      const box = node.getBoundingClientRect();
      const rect = this.getBoundingClientRect();
      const top = rect.top - box.top - node.clientTop;
      const left = rect.left - box.left - node.clientLeft;
      node.scrollBy({
        top: scrollY ? offset(top, top + rect.height, node.clientHeight, block) : 0,
        left: scrollX ? offset(left, left + rect.width, node.clientWidth, inline) : 0,
        behavior: scrollBehavior,
      });
    }
    const rect = this.getBoundingClientRect();
    window.scrollBy({
      top: offset(rect.top, rect.bottom, window.innerHeight, block),
      left: offset(rect.left, rect.right, window.innerWidth, inline),
      behavior: scrollBehavior,
    });
  };
}
