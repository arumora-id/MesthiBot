import { onSettled } from "solid-js";
import {
  CendrawasihFigure,
  KomodoFigure,
  MaleoFigure,
  OrangutanFigure,
  RhinoFigure,
  TarsiusFigure,
} from "./LandingMascots";

const TERRACES = [
  "M0 300 Q360 250 720 292 T1440 270",
  "M0 330 Q360 288 720 326 T1440 306",
  "M0 358 Q360 322 720 356 T1440 340",
] as const;

const BACK_CANOPY =
  "M0 420 V372 q40-40 90-18 q30-44 90-22 q40-40 100-6 q50-36 100 0 q40-34 96-6 q44-40 104-8 q46-38 104 0 q48-34 100-4 q44-40 104-6 q52-36 100 4 q40-38 96-6 q46-36 100 2 q44-34 96 0 q34-20 70 6 L1440 372 V420Z";
const FRONT_CANOPY =
  "M0 420 V392 q60-30 120-6 q50-30 120 0 q60-30 130 0 q60-28 130 2 q60-30 130 0 q60-30 130 0 q60-28 130 0 q60-30 130 0 q60-30 130 0 q60-28 130 0 q50-24 110 0 L1440 390 V420Z";

const SPLINE = ".45 0 .55 1;.45 0 .55 1";

function Cloud(props: { class: string; scale: number }) {
  return (
    <g class={`landing-cloud ${props.class}`}>
      <g transform={`scale(${props.scale})`}>
        <ellipse cx="0" cy="0" rx="70" ry="18" />
        <ellipse cx="-30" cy="-12" rx="34" ry="20" />
        <ellipse cx="22" cy="-16" rx="40" ry="24" />
      </g>
    </g>
  );
}

export function LandingLandscape() {
  let scene: SVGSVGElement | undefined;
  onSettled(() => {
    if (!scene) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (still.matches) {
      scene.pauseAnimations();
      return;
    }
    const layers = [...scene.querySelectorAll<SVGGElement>("[data-depth]")];
    let frame = 0;
    const move = () => {
      frame = 0;
      const offset = Math.min(window.scrollY, 900);
      for (const layer of layers) layer.style.translate = `0 ${(offset * Number(layer.dataset.depth)).toFixed(1)}px`;
    };
    const onScroll = () => {
      if (frame === 0) frame = window.requestAnimationFrame(move);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  });

  return (
    <div class="landing-landscape" aria-hidden="true">
      <svg ref={scene} viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <g class="landing-clouds">
          <Cloud class="landing-cloud-1" scale={1} />
          <Cloud class="landing-cloud-2" scale={0.78} />
          <Cloud class="landing-cloud-3" scale={1.3} />
        </g>
        <g class="landing-flyer" opacity="0">
          <animate attributeName="opacity" from="0" to="1" dur="0.01s" fill="freeze" />
          <animateMotion dur="22s" repeatCount="indefinite" path="M780 96 C900 60 1000 120 1120 84 S1360 70 1520 96" />
          <g transform="scale(.95)">
            <CendrawasihFigure />
          </g>
        </g>
        <g data-depth="0.08">
          <g class="landing-smoke">
            <circle cx="1110" cy="62" r="14" />
            <circle cx="1110" cy="62" r="14" />
            <circle cx="1110" cy="62" r="14" />
            <circle cx="1110" cy="62" r="14" />
            <circle cx="1110" cy="62" r="14" />
          </g>
          <path class="landing-volcano" d="M840 300 L1090 72 Q1110 56 1130 72 L1390 300Z" />
          <path class="landing-crater" d="M1086 76 q24 18 48 0" />
        </g>
        <g data-depth="0.16">
          <path class="landing-hill" d="M0 260 Q240 190 470 250 T980 230 T1440 220 V420 H0Z" />
        </g>
        <g data-depth="0.24">
          <path class="landing-terrace landing-terrace-1" d={`${TERRACES[0]} V420 H0Z`} />
          <path class="landing-terrace landing-terrace-2" d={`${TERRACES[1]} V420 H0Z`} />
          <path class="landing-terrace landing-terrace-3" d={`${TERRACES[2]} V420 H0Z`} />
          <path class="landing-terrace-edge" d={TERRACES[0]} />
          <path class="landing-terrace-edge" d={TERRACES[1]} />
          <path class="landing-shimmer landing-shimmer-1" d={TERRACES[0]} />
          <path class="landing-shimmer landing-shimmer-2" d={TERRACES[1]} />
          <path class="landing-shimmer landing-shimmer-3" d={TERRACES[2]} />
          <g transform="translate(190 232) scale(.72)">
            <MaleoFigure />
          </g>
          <g transform="translate(330 210)">
            <animateTransform
              attributeName="transform"
              type="translate"
              values="330 210;640 210;640 210;330 210"
              keyTimes="0;.49;.5;1"
              dur="46s"
              repeatCount="indefinite"
            />
            <g>
              <animateTransform
                attributeName="transform"
                type="scale"
                values="1 1;-1 1"
                keyTimes="0;.5"
                calcMode="discrete"
                dur="46s"
                repeatCount="indefinite"
              />
              <g transform="translate(-65 0)">
                <RhinoFigure />
              </g>
            </g>
          </g>
          <g transform="translate(840 210) scale(1.15)">
            <KomodoFigure />
          </g>
        </g>
        <g data-depth="0.3">
          <path class="landing-trunk" d="M1296 400 C1290 320 1300 250 1292 170" />
          <path class="landing-branch" d="M1294 196 C1270 186 1240 180 1214 182" />
          <g class="landing-crown">
            <circle cx="1296" cy="150" r="46" />
            <circle cx="1256" cy="164" r="30" />
            <circle cx="1338" cy="166" r="34" />
            <circle cx="1300" cy="112" r="30" />
          </g>
          <g class="landing-crown-light">
            <circle cx="1278" cy="132" r="20" />
            <circle cx="1322" cy="140" r="18" />
          </g>
          <g transform="translate(1169 173) scale(.95)">
            <OrangutanFigure />
          </g>
        </g>
        <g data-depth="0.32">
          <g class="landing-sway landing-sway-slow">
            <path class="landing-canopy-back" d={BACK_CANOPY} />
          </g>
          <g transform="translate(560 327) scale(.8)">
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 90;0 90;0 0;0 0;0 90;0 90"
                keyTimes="0;.35;.45;.8;.9;1"
                calcMode="spline"
                keySplines={`0 0 1 1;${SPLINE};0 0 1 1;${SPLINE}`}
                dur="12s"
                repeatCount="indefinite"
              />
              <TarsiusFigure />
            </g>
          </g>
        </g>
        <g data-depth="0.4">
          <g class="landing-sway">
            <path class="landing-canopy-front" d={FRONT_CANOPY} />
          </g>
        </g>
      </svg>
    </div>
  );
}
