const INK = "#64748b";

/** 눈금 길이가 5칸마다 길어지는 자 (장식용). */
function Ruler() {
  return (
    <svg viewBox="0 0 400 56" className="absolute top-[18%] left-16 w-[360px] origin-top-left rotate-90" fill="none">
      <rect x="1" y="1" width="398" height="54" rx="6" fill="#fde68a" fillOpacity="0.55" stroke={INK} strokeWidth="1.5" />
      {Array.from({ length: 39 }, (_, i) => {
        const x = 10 + i * 10;
        const h = i % 5 === 0 ? 20 : 11;
        return <line key={i} x1={x} y1="1" x2={x} y2={1 + h} stroke={INK} strokeWidth="1.5" />;
      })}
      <text x="60" y="42" fontSize="11" fill={INK} fontFamily="monospace">
        10
      </text>
      <text x="160" y="42" fontSize="11" fill={INK} fontFamily="monospace">
        20
      </text>
      <text x="260" y="42" fontSize="11" fill={INK} fontFamily="monospace">
        30
      </text>
    </svg>
  );
}

/** 컴퍼스: 한쪽은 바늘, 한쪽은 연필심. 아래에 그리다 만 원호가 있다. */
function Compass() {
  return (
    <svg viewBox="0 0 150 230" className="absolute top-20 right-3 w-[80px] rotate-[14deg]" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <rect x="64" y="2" width="12" height="18" rx="4" fill="#cbd5e1" stroke={INK} strokeWidth="2" />
      <circle cx="70" cy="30" r="10" fill="#e2e8f0" stroke={INK} strokeWidth="2" />
      <path d="M64 38 L30 190" stroke={INK} strokeWidth="6" />
      <path d="M30 190 L26 208" stroke={INK} strokeWidth="2.5" />
      <path d="M76 38 L112 176" stroke={INK} strokeWidth="6" />
      <path d="M112 176 L116 196 L108 196 Z" fill="#f59e0b" stroke={INK} strokeWidth="2" />
      <path d="M26 212 Q70 236 116 200" stroke={INK} strokeWidth="1.5" strokeDasharray="5 5" />
    </svg>
  );
}

/** 치수선을 그려 둔 종이 한 장. 오른쪽 위 모서리가 접혀 있다. */
function Paper() {
  return (
    <svg viewBox="0 0 220 280" className="absolute bottom-4 left-2 w-[clamp(90px,7.5vw,190px)] -rotate-6" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 8 H170 L212 50 V272 H8 Z" fill="#ffffff" stroke={INK} strokeWidth="2" />
      <path d="M170 8 V50 H212" fill="#e2e8f0" stroke={INK} strokeWidth="2" />
      <path d="M30 80 H150 M30 100 H120" stroke="#cbd5e1" strokeWidth="3" />
      <path d="M36 170 H176" stroke="#0f766e" strokeWidth="3" />
      <path d="M36 190 V210 M176 190 V210 M36 200 H176" stroke={INK} strokeWidth="1.5" />
      <path d="M44 196 L36 200 L44 204 M168 196 L176 200 L168 204" stroke={INK} strokeWidth="1.5" />
      <text x="106" y="196" fontSize="11" fill={INK} fontFamily="monospace" textAnchor="middle">
        120 mm
      </text>
      <path d="M30 240 H110" stroke="#cbd5e1" strokeWidth="3" />
    </svg>
  );
}

/** 연필 캐릭터: 손을 흔들며 웃고 있다. */
function PencilMascot() {
  return (
    <svg viewBox="0 0 170 250" className="absolute right-2 bottom-3 w-[clamp(90px,8vw,170px)] rotate-3" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="85" cy="240" rx="42" ry="6" fill={INK} fillOpacity="0.15" />
      <rect x="55" y="22" width="60" height="24" rx="8" fill="#fda4af" stroke={INK} strokeWidth="2.5" />
      <rect x="55" y="46" width="60" height="14" fill="#cbd5e1" stroke={INK} strokeWidth="2.5" />
      <path d="M55 53 H115" stroke={INK} strokeWidth="1.5" />
      <rect x="55" y="60" width="60" height="124" fill="#fcd34d" stroke={INK} strokeWidth="2.5" />
      <path d="M72 60 V184 M98 60 V184" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="2" />
      <path d="M55 184 H115 L85 232 Z" fill="#fde7c0" stroke={INK} strokeWidth="2.5" />
      <path d="M75 216 H95 L85 232 Z" fill="#475569" />
      <circle cx="73" cy="104" r="7" fill="#ffffff" stroke={INK} strokeWidth="2" />
      <circle cx="97" cy="104" r="7" fill="#ffffff" stroke={INK} strokeWidth="2" />
      <circle cx="75" cy="106" r="3" fill={INK} />
      <circle cx="99" cy="106" r="3" fill={INK} />
      <circle cx="63" cy="122" r="5" fill="#fb7185" fillOpacity="0.45" />
      <circle cx="107" cy="122" r="5" fill="#fb7185" fillOpacity="0.45" />
      <path d="M73 124 Q85 138 97 124" stroke={INK} strokeWidth="2.5" />
      <path d="M55 140 Q30 134 24 106" stroke={INK} strokeWidth="4" />
      <circle cx="23" cy="100" r="7" fill="#fcd34d" stroke={INK} strokeWidth="2.5" />
      <path d="M115 148 Q140 154 148 178" stroke={INK} strokeWidth="4" />
      <circle cx="149" cy="184" r="7" fill="#fcd34d" stroke={INK} strokeWidth="2.5" />
    </svg>
  );
}

/** 모든 화면 뒤에 깔리는 장식. 약하게 보이도록 투명도를 낮추고, 클릭과 읽기 흐름을 방해하지 않는다. */
export function DraftingBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-45 select-none">
      <Ruler />
      <Compass />
      <Paper />
      <PencilMascot />
    </div>
  );
}
