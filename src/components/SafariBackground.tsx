/**
 * Animated savanna backdrop — fixed, very low-opacity scene with African
 * silhouettes (elephant, giraffe, acacia trees) plus real CSS animations:
 *   • Birds glide across the sky
 *   • Acacia canopies sway gently
 *   • Clouds drift slowly
 *   • Sun halo pulses
 *   • Dust motes float upward
 */
export default function SafariBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Warm sand wash */}
      <div className="absolute inset-0 bg-gradient-to-b from-sand-50 via-sand-100 to-sand-200/80" />

      {/* ---- Clouds layer (slow drift) ---- */}
      <svg className="absolute inset-x-0 top-[6%] h-24 w-full opacity-[0.12]" viewBox="0 0 1440 100" preserveAspectRatio="none">
        <g className="animate-drift-slow">
          <ellipse cx="220" cy="50" rx="120" ry="28" fill="#c9b184" />
          <ellipse cx="300" cy="44" rx="80" ry="22" fill="#c9b184" />
          <ellipse cx="180" cy="48" rx="60" ry="18" fill="#c9b184" />
        </g>
        <g className="animate-drift-medium">
          <ellipse cx="900" cy="38" rx="140" ry="30" fill="#c9b184" />
          <ellipse cx="1000" cy="34" rx="90" ry="20" fill="#c9b184" />
          <ellipse cx="850" cy="40" rx="70" ry="18" fill="#c9b184" />
        </g>
      </svg>

      {/* ---- Sun with pulsing halo ---- */}
      <div className="absolute right-[18%] top-[10%]">
        <div className="absolute -inset-16 rounded-full bg-[#d9912b] opacity-[0.06] blur-2xl animate-sun-pulse" />
        <div className="absolute -inset-8 rounded-full bg-[#d9912b] opacity-[0.10] blur-lg animate-sun-pulse-delayed" />
        <svg className="relative h-32 w-32" viewBox="0 0 128 128">
          <circle cx="64" cy="64" r="30" fill="#d9912b" opacity="0.28" />
          <circle cx="64" cy="64" r="48" fill="none" stroke="#d9912b" strokeWidth="1.5" opacity="0.14" />
          <circle cx="64" cy="64" r="60" fill="none" stroke="#d9912b" strokeWidth="0.8" opacity="0.08" />
        </svg>
      </div>

      {/* ---- Main savanna scene ---- */}
      <svg
        className="absolute inset-x-0 bottom-0 h-[72vh] min-h-[420px] w-full"
        viewBox="0 0 1440 500"
        preserveAspectRatio="xMidYMax slice"
        fill="#4b3823"
        role="presentation"
      >
        {/* Rolling hills */}
        <path
          d="M0 468 Q 180 442 380 466 T 760 468 T 1140 464 T 1440 468 L 1440 500 L 0 500 Z"
          fill="#c9b184"
          opacity="0.5"
        />
        <path
          d="M0 484 Q 260 462 520 482 T 1000 480 T 1440 484 L 1440 500 L 0 500 Z"
          fill="#b99e6e"
          opacity="0.45"
        />

        {/* ---- Silhouettes ---- */}
        <g opacity="0.14">
          {/* Acacia tree (left) — canopy sways */}
          <g>
            <path d="M150 446 C 146 416 143 392 146 362 C 150 356 156 356 158 362 C 161 392 158 416 155 446 Z" />
            <g className="animate-sway-tree">
              <path d="M156 385 C 165 372 178 362 194 360 C 190 365 182 372 172 378 C 165 382 160 384 156 385 Z" />
              <ellipse cx="150" cy="358" rx="48" ry="9" />
              <ellipse cx="192" cy="358" rx="40" ry="8" />
              <ellipse cx="168" cy="366" rx="52" ry="7" />
            </g>
          </g>

          {/* Elephant walking (left-centre) */}
          <g className="animate-walk-elephant">
            <rect x="340" y="412" width="15" height="34" rx="6" />
            <rect x="362" y="414" width="14" height="32" rx="6" />
            <rect x="420" y="414" width="14" height="32" rx="6" />
            <rect x="442" y="412" width="15" height="34" rx="6" />
            <ellipse cx="398" cy="400" rx="62" ry="36" />
            <circle cx="330" cy="392" r="30" />
            <ellipse cx="358" cy="392" rx="15" ry="26" />
            <path d="M314 410 C 306 424 300 438 300 452 C 300 459 306 460 308 456 C 312 442 316 428 322 416 Z" />
            <path d="M458 398 C 468 402 473 410 473 420" stroke="#4b3823" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>

          {/* Small acacia (right-centre) — canopy sways */}
          <g>
            <path d="M890 446 C 887 422 885 405 887 380 C 890 375 895 375 897 380 C 899 405 897 422 894 446 Z" />
            <g className="animate-sway-tree-alt">
              <ellipse cx="888" cy="377" rx="36" ry="7" />
              <ellipse cx="916" cy="377" rx="30" ry="6" />
            </g>
          </g>

          {/* Zebra pair (left-centre, grazing) */}
          <g className="animate-graze-zebra">
            {/* Zebra 1 — head down grazing */}
            <ellipse cx="555" cy="430" rx="30" ry="16" />
            <rect x="530" y="430" width="8" height="28" rx="4" />
            <rect x="542" y="432" width="8" height="26" rx="4" />
            <rect x="572" y="432" width="8" height="26" rx="4" />
            <rect x="584" y="430" width="8" height="28" rx="4" />
            <path d="M525 424 C 520 418 514 416 508 418 L 512 428 Z" />
            {/* Tail flick — periodic whip */}
            <g className="animate-tail-flick" style={{ transformOrigin: "586px 422px" }}>
              <path d="M586 422 C 592 416 598 414 600 420" stroke="#4b3823" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </g>
            {/* Zebra 2 — slightly behind */}
            <g opacity="0.8">
              <ellipse cx="620" cy="432" rx="28" ry="14" />
              <rect x="598" y="432" width="7" height="26" rx="3.5" />
              <rect x="608" y="434" width="7" height="24" rx="3.5" />
              <rect x="628" y="434" width="7" height="24" rx="3.5" />
              <rect x="638" y="432" width="7" height="26" rx="3.5" />
              <path d="M594 426 C 588 420 582 420 578 424 L 584 430 Z" />
            </g>
          </g>

          {/* Wildebeest herd — centre-right, walking in line */}
          <g className="animate-walk-wildebeest">
            {/* Wildebeest 1 (lead) */}
            <ellipse cx="750" cy="426" rx="32" ry="18" />
            <rect x="726" y="426" width="9" height="28" rx="4" />
            <rect x="738" y="428" width="9" height="26" rx="4" />
            <rect x="760" y="428" width="9" height="26" rx="4" />
            <rect x="772" y="426" width="9" height="28" rx="4" />
            {/* Head + horns — periodic toss upward */}
            <g className="animate-head-toss" style={{ transformOrigin: "710px 424px" }}>
              <path d="M718 420 C 712 414 706 414 702 420 L 708 428 Z" />
              <path d="M704 418 C 700 410 698 404 702 400" stroke="#4b3823" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M710 416 C 714 408 718 404 722 402" stroke="#4b3823" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </g>
            {/* Tail */}
            <path d="M782 420 C 788 414 792 412 796 416" stroke="#4b3823" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            {/* Beard tuft */}
            <path d="M702 424 C 698 430 696 434 700 436" stroke="#4b3823" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
          <g className="animate-walk-wildebeest" opacity="0.75" style={{ animationDelay: "1.5s" }}>
            {/* Wildebeest 2 (trailing) */}
            <ellipse cx="810" cy="430" rx="28" ry="16" />
            <rect x="790" y="430" width="8" height="26" rx="4" />
            <rect x="800" y="432" width="8" height="24" rx="4" />
            <rect x="816" y="432" width="8" height="24" rx="4" />
            <rect x="826" y="430" width="8" height="26" rx="4" />
            {/* Trailing wildebeest head + horns */}
            <g className="animate-head-toss" style={{ transformOrigin: "776px 422px", animationDelay: "2.5s" }}>
              <path d="M784 424 C 778 418 772 418 768 422 L 774 428 Z" />
              <path d="M770 420 C 766 412 764 406 768 402" stroke="#4b3823" strokeWidth="2" fill="none" strokeLinecap="round" />
              <path d="M776 418 C 780 410 784 406 788 404" stroke="#4b3823" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          </g>

          {/* Giraffe (right) — subtle breathing sway */}
          <g className="animate-giraffe-breathe">
            <rect x="1120" y="395" width="9" height="51" rx="4" />
            <rect x="1136" y="398" width="9" height="48" rx="4" />
            <rect x="1172" y="398" width="9" height="48" rx="4" />
            <rect x="1188" y="395" width="9" height="51" rx="4" />
            <ellipse cx="1158" cy="404" rx="36" ry="20" />
            <path d="M1192 400 C 1198 360 1202 330 1206 306 L 1218 310 C 1216 336 1212 366 1208 406 Z" />
            <ellipse cx="1216" cy="304" rx="13" ry="8" />
            <ellipse cx="1226" cy="306" rx="7" ry="6" />
            <rect x="1210" y="288" width="3" height="12" rx="1.5" />
            <rect x="1220" y="288" width="3" height="12" rx="1.5" />
            <path d="M1204 300 l-8 2 4 6 z" />
            <path d="M1122 400 c-8 2 -12 8 -13 16" stroke="#4b3823" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>

          {/* Additional grass near zebra grazing area */}
          <g className="animate-sway-grass" opacity="0.4">
            <path d="M500 470 Q 503 458 498 446" stroke="#4b3823" strokeWidth="1.5" fill="none" />
            <path d="M540 470 Q 538 460 542 448" stroke="#4b3823" strokeWidth="1.5" fill="none" />
          </g>

          {/* Tall grass patches — sway gently */}
          <g className="animate-sway-grass" opacity="0.6">
            <path d="M600 470 Q 602 455 598 440" stroke="#4b3823" strokeWidth="2" fill="none" />
            <path d="M608 470 Q 610 452 614 436" stroke="#4b3823" strokeWidth="2" fill="none" />
            <path d="M616 470 Q 614 456 618 442" stroke="#4b3823" strokeWidth="1.5" fill="none" />
          </g>
          <g className="animate-sway-grass-alt" opacity="0.5">
            <path d="M1300 472 Q 1303 458 1298 444" stroke="#4b3823" strokeWidth="2" fill="none" />
            <path d="M1310 472 Q 1308 456 1314 440" stroke="#4b3823" strokeWidth="2" fill="none" />
          </g>
        </g>

        {/* ---- Birds that actually fly across ---- */}
        <g stroke="#4b3823" strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.30">
          <path className="animate-fly-bird-1" d="M0 100 q10 -8 20 0 q10 -8 20 0" />
          <path className="animate-fly-bird-2" d="M0 80 q8 -7 16 0 q8 -7 16 0" />
          <path className="animate-fly-bird-3" d="M0 120 q9 -7 18 0 q9 -7 18 0" />
          <path className="animate-fly-bird-4" d="M0 95 q7 -6 14 0 q7 -6 14 0" />
          <path className="animate-fly-bird-5" d="M0 110 q10 -9 20 0 q10 -9 20 0" />
        </g>
      </svg>

      {/* ---- Floating dust motes ---- */}
      <div className="absolute inset-0">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-[#d9912b] animate-float-dust"
            style={{
              width: `${2 + (i % 3)}px`,
              height: `${2 + (i % 3)}px`,
              left: `${8 + (i * 7.5) % 85}%`,
              bottom: `${10 + (i * 13) % 30}%`,
              opacity: 0.08 + (i % 4) * 0.02,
              animationDuration: `${14 + (i % 5) * 4}s`,
              animationDelay: `${i * 1.8}s`,
            }}
          />
        ))}
      </div>

      {/* Soft vignette for depth */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_0%,transparent_55%,rgba(90,70,40,0.07))]" />
    </div>
  );
}
