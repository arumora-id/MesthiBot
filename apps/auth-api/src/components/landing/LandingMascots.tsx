import type { JSX } from "@solidjs/web";

export type LandingMascotName = "rhino" | "maleo" | "komodo" | "orangutan" | "tarsius" | "cendrawasih";

export function RhinoFigure(): JSX.Element {
  return (
    <g>
      <path d="M22 70 q-10 4 -8 16" fill="none" stroke="#5d6366" stroke-width="4" stroke-linecap="round" />
      <rect x="30" y="80" width="11" height="26" rx="5" fill="#5d6366">
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-12 35.5 80;12 35.5 80;-12 35.5 80"
          dur="1.1s"
          begin="-.55s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
      </rect>
      <rect x="76" y="80" width="11" height="26" rx="5" fill="#5d6366">
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-12 81.5 80;12 81.5 80;-12 81.5 80"
          dur="1.1s"
          begin="-.55s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
      </rect>
      <g>
        <animateTransform
          attributeName="transform"
          type="translate"
          values="0 0;0 -1.6;0 0"
          dur=".55s"
          repeatCount="indefinite"
        />
        <ellipse cx="60" cy="72" rx="42" ry="25" fill="#8d9397" />
        <path d="M44 50 q-6 22 0 44 M80 50 q6 22 0 44" fill="none" stroke="#6b7174" stroke-width="2.5" opacity=".7" />
        <ellipse cx="62" cy="58" rx="34" ry="9" fill="#a3a9ad" opacity=".55" />
        <path d="M88 56 q18 -6 28 6 q6 10 -2 20 q-12 8 -28 2z" fill="#8d9397" />
        <path d="M113 66 q9 -7 6 -19 q-8 6 -12 16z" fill="#efe6cf" />
        <ellipse cx="90" cy="50" rx="5" ry="9" fill="#7b8184" transform="rotate(-20 90 50)" />
        <circle cx="102" cy="64" r="2.6" fill="#1d2326" />
        <circle cx="103" cy="63" r=".9" fill="#fff" />
        <path d="M108 76 q4 2 8 0" fill="none" stroke="#5d6366" stroke-width="2" stroke-linecap="round" />
        <path d="M70 48 L90 25 L110 48 Q90 55 70 48Z" fill="#e7bd68" />
        <path d="M90 25 L80 50 M90 25 L90 52 M90 25 L100 50" stroke="#c4964a" stroke-width="1.6" />
        <path d="M70 48 Q90 55 110 48" fill="none" stroke="#b3843c" stroke-width="2" />
      </g>
      <rect x="44" y="80" width="11" height="26" rx="5" fill="#5d6366">
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-12 49.5 80;12 49.5 80;-12 49.5 80"
          dur="1.1s"
          begin="0s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
      </rect>
      <rect x="90" y="80" width="11" height="26" rx="5" fill="#5d6366">
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-12 95.5 80;12 95.5 80;-12 95.5 80"
          dur="1.1s"
          begin="0s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
      </rect>
    </g>
  );
}

export function MaleoFigure(): JSX.Element {
  return (
    <g>
      <ellipse cx="96" cy="100" rx="13" ry="16" fill="#f4ead6" />
      <ellipse cx="92" cy="94" rx="4" ry="6" fill="#fff" opacity=".7" />
      <path d="M50 84 v20 M62 84 v20" stroke="#5a5550" stroke-width="4" stroke-linecap="round" />
      <path d="M44 104 h12 M56 104 h12" stroke="#5a5550" stroke-width="3" stroke-linecap="round" />
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="0 60 70;-8 60 70;0 60 70"
          dur="2.4s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
        <path d="M22 66 q-8 -10 -4 -22 q12 6 16 18z" fill="#1f1f1f" />
        <ellipse cx="52" cy="68" rx="28" ry="20" fill="#232323" />
        <ellipse cx="58" cy="76" rx="18" ry="11" fill="#f3c6c1" />
        <path d="M66 54 q6 -14 16 -16 q6 6 2 16z" fill="#232323" />
        <circle cx="82" cy="42" r="10" fill="#f2b3ac" />
        <path d="M76 34 q4 -12 12 -8 q-2 6 -4 10z" fill="#2b2b2b" />
        <path d="M90 42 l8 2 l-8 3z" fill="#e7a23c" />
        <circle cx="84" cy="41" r="2" fill="#1a1a1a" />
        <circle cx="84.6" cy="40.4" r=".6" fill="#fff" />
      </g>
    </g>
  );
}

export function KomodoFigure(): JSX.Element {
  return (
    <g>
      <path d="M8 66 Q20 46 70 50 Q130 44 156 62 Q150 72 80 72 Q20 74 8 66Z" fill="#6e6a60" />
      <path d="M30 60 Q80 52 140 60" fill="none" stroke="#85806f" stroke-width="3" opacity=".6" />
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-5 40 46;5 40 46;-5 40 46"
          dur="4s"
          begin="0s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
        <path d="M42 46 Q14 44 2 54 Q18 52 44 52Z" fill="#6b7a48" />
      </g>
      <path
        d="M56 48 q-8 8 -14 12 M96 48 q4 8 12 12"
        fill="none"
        stroke="#5a6838"
        stroke-width="7"
        stroke-linecap="round"
      />
      <ellipse cx="74" cy="44" rx="36" ry="10" fill="#7b8a52" />
      <ellipse cx="74" cy="49" rx="30" ry="4" fill="#9aa86a" opacity=".8" />
      <g fill="#59663a">
        <ellipse cx="60" cy="40" rx="4" ry="2" />
        <ellipse cx="74" cy="38" rx="3.5" ry="2" />
        <ellipse cx="88" cy="40" rx="4" ry="2" />
        <ellipse cx="66" cy="45" rx="3" ry="1.6" />
      </g>
      <path
        d="M66 50 q-6 8 -12 10 M88 50 q6 8 14 10"
        fill="none"
        stroke="#6b7a48"
        stroke-width="6"
        stroke-linecap="round"
      />
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-3 112 44;3 112 44;-3 112 44"
          dur="5s"
          begin="-2s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
        <path d="M104 40 Q120 34 138 40 Q140 46 124 48 Q110 50 104 46Z" fill="#7b8a52" />
        <circle cx="122" cy="40" r="2.2" fill="#1d2010" />
        <circle cx="122.6" cy="39.4" r=".7" fill="#fff" />
        <path d="M124 46 q6 1 12 -1" fill="none" stroke="#4f5c31" stroke-width="1.4" />
        <g transform="translate(138 44)">
          <g>
            <animateTransform
              attributeName="transform"
              type="scale"
              values="0 1;0 1;1 1;0 1;0 1;1 1;0 1"
              keyTimes="0;.6;.65;.7;.8;.85;.9"
              dur="3.6s"
              repeatCount="indefinite"
              additive="sum"
            />
            <path d="M0 0 h9 l4 -3 M9 0 l4 3" fill="none" stroke="#e8603f" stroke-width="2" stroke-linecap="round" />
          </g>
        </g>
      </g>
    </g>
  );
}

export function OrangutanFigure(): JSX.Element {
  return (
    <g>
      <animateTransform
        attributeName="transform"
        type="rotate"
        values="-9 60 4;9 60 4;-9 60 4"
        dur="3.6s"
        begin="0s"
        repeatCount="indefinite"
        calcMode="spline"
        keySplines=".45 0 .55 1;.45 0 .55 1"
      />
      <path d="M64 50 Q56 28 60 6" fill="none" stroke="#c4552a" stroke-width="11" stroke-linecap="round" />
      <circle cx="60" cy="6" r="7.5" fill="#8f3a1b" />
      <path d="M44 58 q-18 18 -12 40" fill="none" stroke="#c4552a" stroke-width="10" stroke-linecap="round">
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-14 44 60;14 44 60;-14 44 60"
          dur="2.4s"
          begin="-1s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
      </path>
      <ellipse cx="57" cy="72" rx="22" ry="27" fill="#c4552a" />
      <path
        d="M40 62 q-6 6 -2 14 M74 60 q6 6 3 14 M50 96 q2 6 -2 10"
        fill="none"
        stroke="#a5421f"
        stroke-width="3"
        stroke-linecap="round"
      />
      <path
        d="M50 94 q-6 12 0 22 M66 94 q8 10 3 22"
        fill="none"
        stroke="#9c3f1d"
        stroke-width="9"
        stroke-linecap="round"
      />
      <circle cx="50" cy="44" r="17" fill="#c4552a" />
      <path d="M36 34 q4 -10 14 -10 q-6 4 -4 8z M52 26 q8 -4 14 4 q-8 -2 -10 2z" fill="#a5421f" />
      <ellipse cx="50" cy="48" rx="12" ry="11" fill="#f0c49a" />
      <circle cx="45" cy="45" r="2.4" fill="#2b1a10" />
      <circle cx="55" cy="45" r="2.4" fill="#2b1a10" />
      <circle cx="45.8" cy="44.2" r=".8" fill="#fff" />
      <circle cx="55.8" cy="44.2" r=".8" fill="#fff" />
      <path d="M45 53 q5 4 10 0" fill="none" stroke="#7a3a1c" stroke-width="2" stroke-linecap="round" />
    </g>
  );
}

export function TarsiusFigure(): JSX.Element {
  return (
    <g>
      <ellipse cx="32" cy="22" rx="13" ry="18" fill="#a77e55" transform="rotate(-18 32 22)" />
      <ellipse cx="32" cy="24" rx="7" ry="11" fill="#e6b98f" transform="rotate(-18 32 24)" />
      <ellipse cx="88" cy="22" rx="13" ry="18" fill="#a77e55" transform="rotate(18 88 22)" />
      <ellipse cx="88" cy="24" rx="7" ry="11" fill="#e6b98f" transform="rotate(18 88 24)" />
      <ellipse cx="60" cy="50" rx="38" ry="31" fill="#b58c62" />
      <ellipse cx="60" cy="58" rx="24" ry="20" fill="#d8b68c" />
      <circle cx="44" cy="46" r="16" fill="#f3c23e" />
      <circle cx="76" cy="46" r="16" fill="#f3c23e" />
      <g>
        <animateTransform
          attributeName="transform"
          type="translate"
          values="0 0;3 0;3 0;-3 0;-3 0;0 0"
          keyTimes="0;.15;.45;.55;.85;1"
          dur="6s"
          repeatCount="indefinite"
        />
        <circle cx="44" cy="46" r="10" fill="#17130e" />
        <circle cx="76" cy="46" r="10" fill="#17130e" />
        <circle cx="47" cy="42" r="3.2" fill="#fff" />
        <circle cx="79" cy="42" r="3.2" fill="#fff" />
      </g>
      <ellipse cx="44" cy="31" rx="17" ry="0" fill="#b58c62">
        <animate attributeName="ry" values="0;0;14;0;0" keyTimes="0;.86;.9;.94;1" dur="4.2s" repeatCount="indefinite" />
      </ellipse>
      <ellipse cx="76" cy="31" rx="17" ry="0" fill="#b58c62">
        <animate attributeName="ry" values="0;0;14;0;0" keyTimes="0;.86;.9;.94;1" dur="4.2s" repeatCount="indefinite" />
      </ellipse>
      <path d="M57 62 q3 2 6 0" fill="none" stroke="#6d4b2e" stroke-width="2" stroke-linecap="round" />
      <g fill="#9c7350">
        <ellipse cx="30" cy="80" rx="4" ry="6" />
        <ellipse cx="39" cy="82" rx="4" ry="6" />
        <ellipse cx="81" cy="82" rx="4" ry="6" />
        <ellipse cx="90" cy="80" rx="4" ry="6" />
      </g>
    </g>
  );
}

export function CendrawasihFigure(): JSX.Element {
  return (
    <g>
      <path
        d="M46 32 C30 26 14 40 -14 34 C-26 32 -34 38 -40 36"
        fill="none"
        stroke="#f6d77d"
        stroke-width="5"
        stroke-linecap="round"
      >
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-6 46 30;6 46 30;-6 46 30"
          dur="1.6s"
          begin="0s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
      </path>
      <path
        d="M46 30 C28 18 10 30 -16 20 C-28 16 -36 22 -42 18"
        fill="none"
        stroke="#f2b13a"
        stroke-width="5"
        stroke-linecap="round"
      >
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-6 46 30;6 46 30;-6 46 30"
          dur="1.6s"
          begin="-.4s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
      </path>
      <path
        d="M46 34 C30 42 12 52 -12 46 C-24 44 -32 50 -38 50"
        fill="none"
        stroke="#f2b13a"
        stroke-width="4"
        stroke-linecap="round"
      >
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-6 46 30;6 46 30;-6 46 30"
          dur="1.6s"
          begin="-.8s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
      </path>
      <ellipse cx="58" cy="32" rx="19" ry="10" fill="#6b351c" />
      <g transform="translate(56 28)">
        <g>
          <animateTransform
            attributeName="transform"
            type="scale"
            values="1 1;1 -.5;1 1"
            dur=".5s"
            repeatCount="indefinite"
            additive="sum"
          />
          <path d="M0 0 q8 -24 30 -20 q-10 10 -16 22z" fill="#4f2614" />
        </g>
      </g>
      <path d="M66 36 q8 6 14 0 q-6 -4 -14 0z" fill="#2c8c5a" />
      <circle cx="76" cy="26" r="9.5" fill="#f2c540" />
      <path d="M84 24 l9 2.5 l-9 3z" fill="#9fb4c2" />
      <circle cx="78" cy="24" r="2.2" fill="#1a1208" />
      <circle cx="78.6" cy="23.4" r=".7" fill="#fff" />
      <path d="M70 20 q4 -4 9 -3" fill="none" stroke="#2c8c5a" stroke-width="3" stroke-linecap="round" />
    </g>
  );
}

const VIEW_BOXES: Record<LandingMascotName, string> = {
  rhino: "0 0 130 110",
  maleo: "10 20 104 100",
  komodo: "-4 26 164 50",
  orangutan: "10 -4 90 124",
  tarsius: "8 0 104 92",
  cendrawasih: "-44 0 140 60",
};

const FIGURES: Record<LandingMascotName, () => JSX.Element> = {
  rhino: RhinoFigure,
  maleo: MaleoFigure,
  komodo: KomodoFigure,
  orangutan: OrangutanFigure,
  tarsius: TarsiusFigure,
  cendrawasih: CendrawasihFigure,
};

export function LandingMascot(props: { name: LandingMascotName; class?: string }): JSX.Element {
  const Figure = FIGURES[props.name];
  return (
    <svg class={`landing-mascot ${props.class ?? ""}`} viewBox={VIEW_BOXES[props.name]} aria-hidden="true">
      <Figure />
    </svg>
  );
}
