/* 영역전개 io - 3D 클레이 스타일 오리지널 캐릭터 아바타 20종 + 내 폰 사진 로컬 아바타
 * 전부 코드로 그린 오리지널 SVG(오프라인 동작, 외부 파일 없음).
 * 실존 인물, 브랜드, 다른 게임 캐릭터의 이름·로고·외형을 쓰지 않는다(저작권 안전).
 */
(function () {
  'use strict';

  const PALETTES = {
    blue:   { main: '#3b82f6', side: '#1d4ed8', trail: '#93c5fd', light: '#60a5fa' },
    red:    { main: '#ef4444', side: '#b91c1c', trail: '#fca5a5', light: '#f87171' },
    green:  { main: '#22c55e', side: '#15803d', trail: '#86efac', light: '#4ade80' },
    amber:  { main: '#f59e0b', side: '#b45309', trail: '#fde68a', light: '#fbbf24' },
    purple: { main: '#a855f7', side: '#7e22ce', trail: '#d8b4fe', light: '#c084fc' },
    pink:   { main: '#ec4899', side: '#be185d', trail: '#f9a8d4', light: '#f472b6' },
  };

  const BOT_PALETTES = [
    { main: '#14b8a6', side: '#0f766e', trail: '#99f6e4', light: '#2dd4bf' },
    { main: '#f97316', side: '#c2410c', trail: '#fdba74', light: '#fb923c' },
    { main: '#6366f1', side: '#4338ca', trail: '#a5b4fc', light: '#818cf8' },
    { main: '#06b6d4', side: '#0e7490', trail: '#a5f3fc', light: '#22d3ee' },
    { main: '#84cc16', side: '#4d7c0f', trail: '#d9f99d', light: '#a3e635' },
    { main: '#e11d48', side: '#9f1239', trail: '#fda4af', light: '#fb7185' },
  ];

  // 캐릭터마다 고유한 영토 색(20색). hue(0~342)를 18도씩 서로 겹치지 않게 배정한다.
  function hslToHex(h, s, l) {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const to = x => Math.round(255 * x).toString(16).padStart(2, '0');
    return '#' + to(f(0)) + to(f(8)) + to(f(4));
  }
  function huePal(h) {
    return {
      main: hslToHex(h, 84, 55),
      side: hslToHex(h, 74, 37),
      trail: hslToHex(h, 94, 80),
      light: hslToHex(h, 90, 68),
    };
  }

  // ---- SVG helpers ----
  const svgWrap = inner => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">' + inner + '</svg>';
  const bg = (a, b, cx = 30, cy = 20, r = 96) =>
    `<defs><radialGradient id="bg" cx="${cx}%" cy="${cy}%" r="${r}%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>` +
    `<rect width="128" height="128" fill="url(#bg)"/>`;
  const eye = (x, y, r = 4.4) =>
    `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 1.12).toFixed(1)}" fill="#1e293b"/>` +
    `<circle cx="${(x + r * 0.38).toFixed(1)}" cy="${(y - r * 0.42).toFixed(1)}" r="${(r * 0.34).toFixed(1)}" fill="#ffffff" opacity=".95"/>`;
  const smile = (x, y, w = 14, c = '#1e293b') =>
    `<path d="M${x} ${y} q${(w / 2).toFixed(1)} ${(w * 0.48).toFixed(1)} ${w} 0" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`;
  const blush = (x, y, c = '#fb7185') => `<ellipse cx="${x}" cy="${y}" rx="5.2" ry="3.4" fill="${c}" opacity=".58"/>`;

  const ART = {};

  // 1. 사과
  ART.apple = svgWrap(
    bg('#fca5a5', '#991b1b') +
    `<defs>
      <radialGradient id="ap" cx="34%" cy="24%" r="88%"><stop offset="0" stop-color="#ffd0d0"/><stop offset=".5" stop-color="#ef4444"/><stop offset="1" stop-color="#991b1b"/></radialGradient>
      <linearGradient id="lf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bbf7d0"/><stop offset="1" stop-color="#15803d"/></linearGradient>
    </defs>
    <path d="M64 34 C 46 25 20 40 20 70 C20 96 41 113 64 113 C87 113 108 96 108 70 C108 40 82 25 64 34 Z" fill="url(#ap)"/>
    <path d="M50 39 Q64 48 78 39" stroke="#7f1d1d" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/>
    <path d="M63 34 C63 24 68 17 75 14" stroke="#7c2d12" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M71 23 C83 10 100 12 106 19 C98 32 83 34 71 27 Z" fill="url(#lf)"/>
    <ellipse cx="43" cy="53" rx="15" ry="10" transform="rotate(-28 43 53)" fill="#ffffff" opacity=".45"/>
    <ellipse cx="36" cy="84" rx="4" ry="9" transform="rotate(12 36 84)" fill="#ffffff" opacity=".22"/>
    ` + eye(52, 72) + eye(76, 72) + smile(57, 84) + blush(39, 82, '#fecdd3') + blush(89, 82, '#fecdd3')
  );

  // 2. 메론
  ART.melon = svgWrap(
    bg('#bef264', '#3f6212') +
    `<defs>
      <radialGradient id="ml" cx="34%" cy="24%" r="88%"><stop offset="0" stop-color="#f7fee7"/><stop offset=".55" stop-color="#84cc16"/><stop offset="1" stop-color="#4d7c0f"/></radialGradient>
    </defs>
    <ellipse cx="64" cy="108" rx="36" ry="7" fill="#1a2e05" opacity=".3"/>
    <circle cx="64" cy="70" r="42" fill="url(#ml)"/>
    <g stroke="#fef9c3" stroke-width="2" opacity=".6" fill="none" stroke-linecap="round">
      <path d="M27 56 Q64 68 101 56"/><path d="M24 72 Q64 86 104 72"/><path d="M32 88 Q64 100 96 88"/>
      <path d="M49 31 Q59 70 49 108"/><path d="M79 31 Q69 70 79 108"/><path d="M64 28 Q64 70 64 110"/>
    </g>
    <path d="M64 29 C66 19 75 15 82 20" stroke="#854d0e" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M56 29 h16" stroke="#854d0e" stroke-width="3.4" stroke-linecap="round"/>
    <ellipse cx="43" cy="44" rx="13" ry="8" transform="rotate(-30 43 44)" fill="#ffffff" opacity=".55"/>
    ` + eye(52, 73) + eye(76, 73) + smile(57, 85) + blush(39, 83) + blush(89, 83)
  );

  // 3. 수박
  ART.watermelon = svgWrap(
    bg('#86efac', '#166534') +
    `<defs>
      <radialGradient id="wr" cx="35%" cy="20%" r="90%"><stop offset="0" stop-color="#86efac"/><stop offset="1" stop-color="#166534"/></radialGradient>
      <radialGradient id="wf" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#fda4af"/><stop offset=".6" stop-color="#e11d48"/><stop offset="1" stop-color="#9f1239"/></radialGradient>
    </defs>
    <ellipse cx="64" cy="102" rx="46" ry="8" fill="#14532d" opacity=".35"/>
    <path d="M10 94 A54 54 0 0 1 118 94 Z" fill="url(#wr)"/>
    <path d="M18 94 A46 46 0 0 1 110 94 Z" fill="#f0fdf4"/>
    <path d="M24 94 A40 40 0 0 1 104 94 Z" fill="url(#wf)"/>
    <g fill="#1e293b" opacity=".85">
      <ellipse cx="44" cy="72" rx="3" ry="4.4" transform="rotate(-20 44 72)"/>
      <ellipse cx="64" cy="64" rx="3" ry="4.4"/>
      <ellipse cx="84" cy="72" rx="3" ry="4.4" transform="rotate(20 84 72)"/>
    </g>
    <path d="M33 84 Q40 64 56 55" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".3"/>
    ` + eye(51, 82) + eye(77, 82) + smile(57, 91) + blush(37, 90, '#fecdd3') + blush(91, 90, '#fecdd3')
  );

  // 4. 딸기
  ART.strawberry = svgWrap(
    bg('#fda4af', '#9f1239') +
    `<defs>
      <radialGradient id="sb" cx="34%" cy="24%" r="88%"><stop offset="0" stop-color="#ffe4e6"/><stop offset=".5" stop-color="#f43f5e"/><stop offset="1" stop-color="#9f1239"/></radialGradient>
      <linearGradient id="lc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4ade80"/><stop offset="1" stop-color="#15803d"/></linearGradient>
    </defs>
    <path d="M64 40 C 42 26 18 46 24 73 C 29 97 51 110 64 118 C 77 110 99 97 104 73 C 110 46 86 26 64 40 Z" fill="url(#sb)"/>
    <g fill="#fde68a">
      <ellipse cx="42" cy="56" rx="2.4" ry="3.4" transform="rotate(-18 42 56)"/>
      <ellipse cx="64" cy="48" rx="2.4" ry="3.4"/>
      <ellipse cx="86" cy="56" rx="2.4" ry="3.4" transform="rotate(18 86 56)"/>
      <ellipse cx="32" cy="78" rx="2.4" ry="3.4" transform="rotate(-10 32 78)"/>
      <ellipse cx="96" cy="78" rx="2.4" ry="3.4" transform="rotate(10 96 78)"/>
      <ellipse cx="52" cy="102" rx="2.4" ry="3.4"/>
      <ellipse cx="76" cy="102" rx="2.4" ry="3.4"/>
    </g>
    <path d="M64 44 L58 26 L48 36 L40 24 L42 42 L28 40 L44 48 Z" fill="url(#lc)"/>
    <path d="M64 44 L70 26 L80 36 L88 24 L86 42 L100 40 L84 48 Z" fill="url(#lc)"/>
    <path d="M62 44 L62 24" stroke="#166534" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="43" cy="60" rx="9" ry="6" transform="rotate(-28 43 60)" fill="#ffffff" opacity=".5"/>
    ` + eye(52, 74) + eye(76, 74) + smile(57, 85) + blush(39, 84, '#fecdd3') + blush(89, 84, '#fecdd3')
  );

  // 5. 복숭아
  ART.peach = svgWrap(
    bg('#fbcfe8', '#9d174d') +
    `<defs>
      <radialGradient id="pc" cx="34%" cy="24%" r="88%"><stop offset="0" stop-color="#fff1f2"/><stop offset=".5" stop-color="#fb7185"/><stop offset="1" stop-color="#be123c"/></radialGradient>
      <linearGradient id="lf2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bbf7d0"/><stop offset="1" stop-color="#15803d"/></linearGradient>
    </defs>
    <circle cx="50" cy="64" r="34" fill="url(#pc)"/>
    <circle cx="78" cy="64" r="34" fill="url(#pc)"/>
    <path d="M16 68 C18 98 42 114 64 114 C86 114 110 98 112 68 C100 86 84 94 64 94 C44 94 28 86 16 68 Z" fill="url(#pc)"/>
    <path d="M64 34 C56 58 56 92 64 112" stroke="#9f1239" stroke-width="3" opacity=".35" fill="none" stroke-linecap="round"/>
    <path d="M64 36 C66 24 74 18 84 18 C80 30 74 36 64 38 Z" fill="url(#lf2)"/>
    <ellipse cx="42" cy="48" rx="12" ry="8" transform="rotate(-30 42 48)" fill="#ffffff" opacity=".5"/>
    ` + eye(52, 74) + eye(76, 74) + smile(57, 86) + blush(39, 84, '#fecdd3') + blush(89, 84, '#fecdd3')
  );

  // 6. 아보카도
  ART.avocado = svgWrap(
    bg('#d9f99d', '#3f6212') +
    `<defs>
      <radialGradient id="avO" cx="34%" cy="22%" r="90%"><stop offset="0" stop-color="#65a30d"/><stop offset="1" stop-color="#1a2e05"/></radialGradient>
      <radialGradient id="avF" cx="36%" cy="26%" r="88%"><stop offset="0" stop-color="#fefce8"/><stop offset=".6" stop-color="#d9f99d"/><stop offset="1" stop-color="#a3e635"/></radialGradient>
      <radialGradient id="avP" cx="34%" cy="26%" r="85%"><stop offset="0" stop-color="#fbbf24"/><stop offset=".55" stop-color="#b45309"/><stop offset="1" stop-color="#78350f"/></radialGradient>
    </defs>
    <ellipse cx="64" cy="116" rx="30" ry="6" fill="#1a2e05" opacity=".32"/>
    <path d="M64 14 C 44 14 38 36 36 54 C 32 78 26 94 40 107 C 51 118 77 118 88 107 C 102 94 96 78 92 54 C 90 36 84 14 64 14 Z" fill="url(#avO)"/>
    <path d="M64 14 C 44 14 38 36 36 54 C 32 78 26 94 40 107 C 51 118 77 118 88 107 C 102 94 96 78 92 54 C 90 36 84 14 64 14 Z" fill="url(#avF)" transform="translate(64 66) scale(.86) translate(-64 -66)"/>
    <circle cx="64" cy="92" r="15" fill="url(#avP)"/>
    <ellipse cx="58" cy="86" rx="4.4" ry="3" fill="#ffffff" opacity=".45"/>
    <ellipse cx="44" cy="44" rx="8" ry="12" transform="rotate(20 44 44)" fill="#ffffff" opacity=".45"/>
    ` + eye(52, 60) + eye(76, 60) + smile(57, 71) + blush(40, 70) + blush(88, 70)
  );

  // 7. 떡볶이
  ART.tteokbokki = svgWrap(
    bg('#fecaca', '#991b1b') +
    `<defs>
      <radialGradient id="tt" cx="35%" cy="25%" r="90%"><stop offset="0" stop-color="#fca5a5"/><stop offset=".55" stop-color="#dc2626"/><stop offset="1" stop-color="#7f1d1d"/></radialGradient>
      <linearGradient id="ttCake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7ed"/><stop offset="1" stop-color="#fed7aa"/></linearGradient>
      <linearGradient id="ttBowl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
    </defs>
    <g stroke="#ffffff" opacity=".55" stroke-width="4" fill="none" stroke-linecap="round">
      <path d="M44 24 q9 -8 0 -16"/><path d="M64 20 q9 -8 0 -16"/><path d="M84 24 q9 -8 0 -16"/>
    </g>
    <ellipse cx="64" cy="58" rx="42" ry="17" fill="url(#tt)"/>
    <g stroke="#b91c1c" stroke-width="2">
      <rect x="30" y="46" width="32" height="13" rx="6.5" transform="rotate(-14 46 52)" fill="url(#ttCake)"/>
      <rect x="64" y="42" width="32" height="13" rx="6.5" transform="rotate(10 80 48)" fill="url(#ttCake)"/>
      <rect x="46" y="55" width="32" height="13" rx="6.5" transform="rotate(-4 62 61)" fill="url(#ttCake)"/>
    </g>
    <path d="M86 34 L104 38 L90 48 Z" fill="#fde68a" stroke="#d97706" stroke-width="2"/>
    <path d="M20 58 C20 90 40 105 64 105 C88 105 108 90 108 58 Z" fill="url(#ttBowl)"/>
    <path d="M23 64 Q64 76 105 64" stroke="#ef4444" stroke-width="5" fill="none" opacity=".85"/>
    ` + eye(50, 82) + eye(78, 82) + smile(57, 90) + blush(38, 90) + blush(90, 90)
  );

  // 8. 붕어빵
  ART.bungeoppang = svgWrap(
    bg('#fde68a', '#b45309') +
    `<defs>
      <radialGradient id="bgf" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#fef9c3"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></radialGradient>
    </defs>
    <ellipse cx="62" cy="108" rx="36" ry="6" fill="#78350f" opacity=".3"/>
    <path d="M92 66 L118 40 L112 72 L118 104 L92 82 Z" fill="url(#bgf)"/>
    <path d="M54 38 L66 16 L80 40 Z" fill="url(#bgf)"/>
    <path d="M46 98 L58 110 L70 100 Z" fill="url(#bgf)" opacity=".9"/>
    <ellipse cx="58" cy="68" rx="42" ry="34" fill="url(#bgf)"/>
    <g stroke="#92400e" stroke-width="2.2" fill="none" opacity=".45" stroke-linecap="round">
      <path d="M50 52 q6 6 12 0"/><path d="M64 54 q6 6 12 0"/><path d="M76 58 q6 6 12 0"/>
      <path d="M46 66 q6 6 12 0"/><path d="M60 68 q6 6 12 0"/><path d="M74 72 q6 6 12 0"/>
      <path d="M52 80 q6 6 12 0"/><path d="M68 82 q6 6 12 0"/>
    </g>
    <ellipse cx="42" cy="48" rx="12" ry="7" transform="rotate(-28 42 48)" fill="#ffffff" opacity=".55"/>
    <circle cx="34" cy="64" r="9" fill="#1e293b"/><circle cx="36.6" cy="61" r="3" fill="#ffffff"/>
    <path d="M22 74 q7 6 15 2" stroke="#1e293b" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    ` + blush(40, 78, '#fbbf24')
  );

  // 9. 김밥
  ART.gimbap = svgWrap(
    bg('#a7f3d0', '#065f46') +
    `<defs>
      <radialGradient id="gmS" cx="32%" cy="26%" r="90%"><stop offset="0" stop-color="#334155"/><stop offset="1" stop-color="#020617"/></radialGradient>
      <radialGradient id="gmR" cx="36%" cy="28%" r="86%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#fde68a"/></radialGradient>
    </defs>
    <ellipse cx="64" cy="112" rx="38" ry="6" fill="#022c22" opacity=".3"/>
    <circle cx="64" cy="64" r="44" fill="url(#gmS)"/>
    <circle cx="64" cy="64" r="37" fill="url(#gmR)"/>
    <rect x="54" y="42" width="18" height="15" rx="4" fill="#facc15"/>
    <path d="M42 62 q11 -9 22 0 q-11 9 -22 0 Z" fill="#22c55e"/>
    <rect x="70" y="58" width="16" height="9" rx="4.5" fill="#fb923c" transform="rotate(14 78 62)"/>
    <circle cx="58" cy="72" r="8" fill="#f472b6"/>
    <rect x="71" y="70" width="12" height="10" rx="3" fill="#a16207"/>
    <path d="M40 38 A32 32 0 0 1 74 28" stroke="#ffffff" stroke-width="4" fill="none" opacity=".3" stroke-linecap="round"/>
    ` + eye(48, 86) + eye(80, 86) + smile(57, 93, 14) + blush(35, 84, '#fda4af') + blush(93, 84, '#fda4af')
  );

  // 10. 치킨
  ART.chicken = svgWrap(
    bg('#fed7aa', '#9a3412') +
    `<defs>
      <radialGradient id="ck" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#fef3c7"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#7c2d12"/></radialGradient>
    </defs>
    <ellipse cx="66" cy="112" rx="36" ry="6" fill="#431407" opacity=".3"/>
    <g transform="rotate(38 44 88)">
      <rect x="18" y="82" width="36" height="12" rx="6" fill="#fff7ed"/>
      <circle cx="20" cy="82" r="8" fill="#fff7ed"/><circle cx="20" cy="94" r="8" fill="#fff7ed"/>
    </g>
    <path d="M72 20 C 98 22 116 44 112 70 C 108 96 82 110 60 104 C 38 98 28 78 34 56 C 40 36 52 18 72 20 Z" fill="url(#ck)"/>
    <g fill="#fbbf24" opacity=".5">
      <circle cx="94" cy="50" r="8"/><circle cx="80" cy="88" r="9"/><circle cx="52" cy="54" r="6"/><circle cx="100" cy="74" r="6"/>
    </g>
    <g fill="#92400e" opacity=".35">
      <circle cx="60" cy="94" r="5"/><circle cx="88" cy="38" r="5"/>
    </g>
    <ellipse cx="66" cy="38" rx="12" ry="7" transform="rotate(-24 66 38)" fill="#ffffff" opacity=".5"/>
    ` + eye(60, 62) + eye(86, 62) + smile(65, 74, 15) + blush(48, 74) + blush(98, 76)
  );

  // 11. 라면
  ART.ramen = svgWrap(
    bg('#99f6e4', '#115e59') +
    `<defs>
      <linearGradient id="rmB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
      <radialGradient id="rmS" cx="35%" cy="25%" r="88%"><stop offset="0" stop-color="#fef3c7"/><stop offset="1" stop-color="#f59e0b"/></radialGradient>
    </defs>
    <g stroke="#ffffff" opacity=".55" stroke-width="4" fill="none" stroke-linecap="round">
      <path d="M40 20 q9 -8 0 -15"/><path d="M62 16 q9 -8 0 -15"/><path d="M84 20 q9 -8 0 -15"/>
    </g>
    <path d="M32 56 q10 -16 24 -4 q14 12 26 -4 q8 -10 18 0" stroke="#fcd34d" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M32 62 q10 -12 22 -2 q12 10 24 -4 q8 -8 16 0" stroke="#fde68a" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="92" cy="46" rx="15" ry="11" fill="#fff7ed"/>
    <circle cx="92" cy="46" r="6.4" fill="#facc15" stroke="#f59e0b" stroke-width="1.6"/>
    <circle cx="42" cy="42" r="12" fill="#ffffff" stroke="#f9a8d4" stroke-width="3.4"/>
    <path d="M42 42 m-5 0 a5 5 0 1 1 5 5" stroke="#f472b6" stroke-width="2.6" fill="none"/>
    <path d="M16 58 C16 92 38 107 64 107 C90 107 112 92 112 58 Z" fill="url(#rmB)"/>
    <path d="M20 66 Q64 78 108 66" stroke="#ef4444" stroke-width="6" fill="none"/>
    ` + eye(50, 84) + eye(78, 84) + smile(57, 92, 14) + blush(37, 90) + blush(91, 90)
  );

  // 12. 도넛
  ART.donut = svgWrap(
    bg('#f5d0fe', '#86198f') +
    `<defs>
      <radialGradient id="dnD" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#fde68a"/><stop offset=".55" stop-color="#f59e0b"/><stop offset="1" stop-color="#92400e"/></radialGradient>
      <radialGradient id="dnG" cx="36%" cy="22%" r="86%"><stop offset="0" stop-color="#fae8ff"/><stop offset=".5" stop-color="#e879f9"/><stop offset="1" stop-color="#a21caf"/></radialGradient>
      <radialGradient id="dnH" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#4a044e"/><stop offset="1" stop-color="#86198f"/></radialGradient>
    </defs>
    <ellipse cx="64" cy="114" rx="36" ry="6" fill="#4a044e" opacity=".35"/>
    <circle cx="64" cy="70" r="44" fill="url(#dnD)"/>
    <path d="M22 70 C22 42 42 24 64 24 C88 24 108 42 106 70 C105 82 94 84 88 76 C82 86 70 80 64 88 C58 80 46 88 40 79 C33 85 23 82 22 70 Z" fill="url(#dnG)"/>
    <g stroke-width="3.6" stroke-linecap="round">
      <line x1="34" y1="40" x2="39" y2="34" stroke="#fde047"/>
      <line x1="86" y1="34" x2="92" y2="40" stroke="#67e8f9"/>
      <line x1="98" y1="58" x2="104" y2="58" stroke="#fde047"/>
      <line x1="24" y1="58" x2="30" y2="58" stroke="#fca5a5"/>
      <line x1="54" y1="30" x2="58" y2="24" stroke="#86efac"/>
      <line x1="72" y1="30" x2="76" y2="24" stroke="#fca5a5"/>
    </g>
    <circle cx="64" cy="78" r="13" fill="url(#dnH)"/>
    <circle cx="64" cy="78" r="13" fill="none" stroke="#86198f" stroke-width="2" opacity=".6"/>
    <ellipse cx="42" cy="44" rx="12" ry="7" transform="rotate(-28 42 44)" fill="#ffffff" opacity=".55"/>
    ` + eye(44, 58, 4) + eye(84, 58, 4) + smile(57, 94, 14) + blush(30, 68) + blush(98, 68)
  );

  // 13. 큐브 블록맨 (오리지널 블록 캐릭터)
  ART.blockman = svgWrap(
    bg('#c7d2fe', '#3730a3') +
    `<defs>
      <linearGradient id="bmF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#818cf8"/><stop offset="1" stop-color="#4338ca"/></linearGradient>
    </defs>
    <ellipse cx="64" cy="118" rx="38" ry="6" fill="#1e1b4b" opacity=".35"/>
    <rect x="16" y="45" width="16" height="30" rx="6" fill="#818cf8"/>
    <rect x="96" y="45" width="16" height="30" rx="6" fill="#312e81"/>
    <path d="M34 26 L96 18 L104 32 L42 40 Z" fill="#c7d2fe"/>
    <path d="M104 32 L116 24 L116 82 L104 94 Z" fill="#312e81"/>
    <rect x="34" y="32" width="70" height="60" rx="5" fill="url(#bmF)"/>
    <rect x="34" y="32" width="70" height="7" rx="3" fill="#ffffff" opacity=".28"/>
    <rect x="41" y="92" width="22" height="16" rx="5" fill="#4338ca"/>
    <rect x="71" y="92" width="22" height="16" rx="5" fill="#312e81"/>
    ` + eye(53, 58, 5) + eye(85, 58, 5) + smile(61, 74, 18, '#0f172a') + `<path d="M46 84 h16" stroke="#c7d2fe" stroke-width="3" opacity=".5" stroke-linecap="round"/>`
  );

  // 14. 마이크 팝스타 (오리지널 팝 아이돌 느낌)
  ART.popstar = svgWrap(
    bg('#ddd6fe', '#4c1d95') +
    `<defs>
      <radialGradient id="psH" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#fdf4ff"/><stop offset=".55" stop-color="#e879f9"/><stop offset="1" stop-color="#7e22ce"/></radialGradient>
      <linearGradient id="psHair" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a855f7"/><stop offset="1" stop-color="#3b0764"/></linearGradient>
      <radialGradient id="psMic" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#94a3b8"/><stop offset="1" stop-color="#475569"/></radialGradient>
    </defs>
    <path d="M36 48 L40 26 L52 38 L64 24 L76 38 L88 26 L92 48 Z" fill="#fde047" stroke="#a16207" stroke-width="2" opacity=".9"/>
    <circle cx="64" cy="70" r="36" fill="url(#psH)"/>
    <path d="M28 62 C24 32 46 18 68 20 C90 22 104 40 98 62 C90 46 76 42 60 46 C46 48 34 52 28 62 Z" fill="url(#psHair)"/>
    <path d="M30 60 A36 36 0 0 1 98 60" stroke="#0f172a" stroke-width="4.4" fill="none" stroke-linecap="round"/>
    <circle cx="28" cy="64" r="8" fill="#0f172a"/><circle cx="28" cy="64" r="4" fill="#f472b6"/>
    <path d="M30 70 q10 16 24 14" stroke="#0f172a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="54" cy="84" r="5" fill="#0f172a"/>
    <g transform="rotate(-24 98 92)">
      <rect x="92" y="76" width="11" height="34" rx="5" fill="#1e293b"/>
      <circle cx="97.5" cy="74" r="13" fill="url(#psMic)"/>
      <path d="M86 70 h23 M86 78 h23 M97.5 62 v24" stroke="#64748b" stroke-width="1.6" opacity=".7"/>
    </g>
    <ellipse cx="46" cy="40" rx="10" ry="6" transform="rotate(-28 46 40)" fill="#ffffff" opacity=".45"/>
    ` + eye(50, 66, 4.2) + eye(76, 66, 4.2) + smile(56, 76, 16) + blush(38, 76, '#f472b6') + blush(88, 76, '#f472b6') +
    `<g fill="#fde047"><path d="M112 22 q6 -8 0 -12 v18" stroke="#fde047" stroke-width="3" fill="none"/><circle cx="110" cy="28" r="4"/></g>`
  );

  // 15. 선글라스 시바견
  ART.shiba = svgWrap(
    bg('#fed7aa', '#c2410c') +
    `<defs>
      <radialGradient id="shH" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#fff7ed"/><stop offset=".55" stop-color="#fb923c"/><stop offset="1" stop-color="#9a3412"/></radialGradient>
    </defs>
    <path d="M30 48 L26 14 L54 34 Z" fill="#fb923c"/><path d="M34 43 L32 23 L48 35 Z" fill="#fed7aa"/>
    <path d="M98 48 L102 14 L74 34 Z" fill="#fb923c"/><path d="M94 43 L96 23 L80 35 Z" fill="#fed7aa"/>
    <path d="M18 64 C18 38 38 28 64 28 C90 28 110 38 110 64 C110 90 90 106 64 106 C38 106 18 90 18 64 Z" fill="url(#shH)"/>
    <ellipse cx="64" cy="84" rx="30" ry="21" fill="#fff7ed"/>
    <g fill="#0f172a">
      <rect x="26" y="52" width="34" height="20" rx="9"/>
      <rect x="68" y="52" width="34" height="20" rx="9"/>
      <rect x="58" y="59" width="12" height="5"/>
    </g>
    <path d="M32 57 L44 57 M74 57 L86 57" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".5"/>
    <ellipse cx="64" cy="78" rx="6" ry="4.4" fill="#1e293b"/>
    <path d="M56 86 q8 8 16 0" fill="none" stroke="#1e293b" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M60 92 q4 9 8 0 Z" fill="#fb7185"/>
    `
  );

  // 16. 왕관 고양이
  ART.kingcat = svgWrap(
    bg('#f3e8ff', '#6b21a8') +
    `<defs>
      <radialGradient id="kcH" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#fde68a"/><stop offset="1" stop-color="#b45309"/></radialGradient>
      <linearGradient id="kcC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef9c3"/><stop offset=".5" stop-color="#facc15"/><stop offset="1" stop-color="#b45309"/></linearGradient>
    </defs>
    <path d="M26 52 L24 16 L52 38 Z" fill="#fcd34d"/><path d="M31 46 L30 26 L46 38 Z" fill="#fda4af"/>
    <path d="M102 52 L104 16 L76 38 Z" fill="#fcd34d"/><path d="M97 46 L98 26 L82 38 Z" fill="#fda4af"/>
    <ellipse cx="64" cy="72" rx="41" ry="37" fill="url(#kcH)"/>
    <path d="M36 30 L40 8 L52 20 L64 4 L76 20 L88 8 L92 30 Z" fill="url(#kcC)" stroke="#a16207" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="44" cy="22" r="3.4" fill="#ef4444"/><circle cx="64" cy="16" r="3.8" fill="#3b82f6"/><circle cx="84" cy="22" r="3.4" fill="#22c55e"/>
    <path d="M44 98 q6 6 12 0 M72 98 q6 6 12 0" stroke="#d97706" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>
    <path d="M22 76 L38 79 M22 86 L38 85 M106 76 L90 79 M106 86 L90 85" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/>
    ` + eye(50, 68, 5) + eye(78, 68, 5) +
    `<path d="M61 78 L67 78 L64 83 Z" fill="#ec4899"/>` + smile(57, 86, 14) + blush(38, 82) + blush(90, 82)
  );

  // 17. 아기 펭귄
  ART.penguin = svgWrap(
    bg('#bae6fd', '#1e3a8a') +
    `<defs>
      <radialGradient id="pgB" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#60a5fa"/><stop offset=".55" stop-color="#1d4ed8"/><stop offset="1" stop-color="#172554"/></radialGradient>
    </defs>
    <ellipse cx="64" cy="116" rx="34" ry="6" fill="#172554" opacity=".35"/>
    <ellipse cx="20" cy="76" rx="10" ry="21" transform="rotate(16 20 76)" fill="#1e40af"/>
    <ellipse cx="108" cy="76" rx="10" ry="21" transform="rotate(-16 108 76)" fill="#1e40af"/>
    <ellipse cx="64" cy="70" rx="38" ry="42" fill="url(#pgB)"/>
    <path d="M40 54 C40 34 50 26 64 26 C78 26 88 34 88 54 C88 76 78 90 64 90 C50 90 40 76 40 54 Z" fill="#f8fafc"/>
    <path d="M56 24 q4 -10 8 0 q4 -10 8 0" stroke="#1e3a8a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="46" cy="100" rx="11" ry="6" fill="#fb923c"/><ellipse cx="82" cy="100" rx="11" ry="6" fill="#fb923c"/>
    ` + eye(52, 56, 4.4) + eye(76, 56, 4.4) +
    `<path d="M58 67 L70 67 L64 77 Z" fill="#fb923c"/>` + blush(42, 70, '#fbcfe8') + blush(86, 70, '#fbcfe8')
  );

  // 18. 미니 우주인
  ART.astro = svgWrap(
    bg('#bae6fd', '#0c4a6e') +
    `<defs>
      <radialGradient id="asH" cx="34%" cy="24%" r="88%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e2e8f0"/><stop offset="1" stop-color="#94a3b8"/></radialGradient>
      <radialGradient id="asV" cx="40%" cy="32%" r="85%"><stop offset="0" stop-color="#67e8f9"/><stop offset=".5" stop-color="#2563eb"/><stop offset="1" stop-color="#1e1b4b"/></radialGradient>
    </defs>
    <path d="M20 112 C24 88 44 80 64 80 C84 80 104 88 108 112 Z" fill="#e2e8f0"/>
    <path d="M50 108 h28 v6 h-28 Z" fill="#ef4444" opacity=".8"/>
    <line x1="64" y1="20" x2="64" y2="6" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
    <circle cx="64" cy="6" r="5" fill="#f43f5e"/>
    <circle cx="64" cy="58" r="42" fill="url(#asH)"/>
    <ellipse cx="64" cy="61" rx="31" ry="26" fill="url(#asV)"/>
    <path d="M41 50 q10 -14 26 -16" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>
    <circle cx="53" cy="60" r="4.4" fill="#ffffff"/><circle cx="75" cy="60" r="4.4" fill="#ffffff"/>
    <path d="M57 71 q7 6 14 0" stroke="#ffffff" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="30" cy="58" rx="7" ry="11" fill="#cbd5e1"/>
    <ellipse cx="98" cy="58" rx="7" ry="11" fill="#94a3b8"/>
    `
  );

  // 19. 말랑 슬라임
  ART.slime = svgWrap(
    bg('#bbf7d0', '#14532d') +
    `<defs>
      <radialGradient id="slB" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#ecfccb"/><stop offset=".5" stop-color="#4ade80"/><stop offset="1" stop-color="#15803d"/></radialGradient>
    </defs>
    <ellipse cx="64" cy="112" rx="40" ry="7" fill="#052e16" opacity=".35"/>
    <path d="M14 92 C14 58 36 26 64 26 C92 26 114 58 114 92 C114 102 102 104 92 100 C86 110 72 110 64 101 C56 110 42 110 36 100 C26 104 14 102 14 92 Z" fill="url(#slB)"/>
    <g fill="#ffffff" opacity=".35">
      <circle cx="40" cy="58" r="6"/><circle cx="80" cy="80" r="4"/><circle cx="92" cy="56" r="3.4"/><circle cx="30" cy="84" r="3"/>
    </g>
    <path d="M36 52 q8 -14 24 -16" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
    ` + eye(52, 72) + eye(76, 72) + smile(57, 83) + blush(39, 82, '#bbf7d0') + blush(89, 82, '#bbf7d0')
  );

  // 20. 구름
  ART.cloud = svgWrap(
    bg('#a5f3fc', '#0369a1') +
    `<defs>
      <radialGradient id="clC" cx="38%" cy="24%" r="86%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e0f2fe"/><stop offset="1" stop-color="#7dd3fc"/></radialGradient>
    </defs>
    <ellipse cx="64" cy="108" rx="38" ry="6" fill="#082f49" opacity=".28"/>
    <g fill="url(#clC)">
      <circle cx="38" cy="76" r="21"/><circle cx="64" cy="56" r="28"/><circle cx="92" cy="74" r="22"/><rect x="38" y="66" width="54" height="32" rx="16"/>
    </g>
    <ellipse cx="46" cy="42" rx="12" ry="7" transform="rotate(-24 46 42)" fill="#ffffff" opacity=".8"/>
    ` + eye(52, 72) + eye(76, 72) + smile(57, 84) + blush(39, 82) + blush(89, 82)
  );

  // 21. 챔피언 (빨간 망토 + 헤드셋)
  ART.champion = svgWrap(
    bg('#fda4af', '#881337') +
    `<defs>
      <radialGradient id="cgF" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#fff7ed"/><stop offset=".6" stop-color="#fdba74"/><stop offset="1" stop-color="#c2410c"/></radialGradient>
      <linearGradient id="cgCape" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f87171"/><stop offset=".6" stop-color="#dc2626"/><stop offset="1" stop-color="#7f1d1d"/></linearGradient>
    </defs>
    <path d="M28 44 C8 62 8 96 24 114 L104 114 C120 96 120 62 100 44 Z" fill="url(#cgCape)"/>
    <path d="M34 62 C24 80 24 98 32 110 M94 62 C104 80 104 98 96 110" stroke="#7f1d1d" stroke-width="3" opacity=".45" fill="none"/>
    <path d="M30 114 C34 94 46 86 64 86 C82 86 94 94 98 114 Z" fill="#1e293b"/>
    <path d="M64 88 L67.5 96 L76 96.6 L69.5 102.4 L71.6 110.6 L64 106 L56.4 110.6 L58.5 102.4 L52 96.6 L60.5 96 Z" fill="#fde047"/>
    <circle cx="64" cy="58" r="31" fill="url(#cgF)"/>
    <path d="M33 54 C32 32 48 22 64 22 C82 22 96 34 95 54 C86 42 74 38 62 40 C48 42 40 48 33 54 Z" fill="#1e293b"/>
    <path d="M32 54 A32 32 0 0 1 96 54" stroke="#0f172a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <rect x="22" y="48" width="13" height="20" rx="6" fill="#dc2626"/>
    <rect x="93" y="48" width="13" height="20" rx="6" fill="#dc2626"/>
    <path d="M98 68 q2 16 -16 18" stroke="#0f172a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="80" cy="86" r="5" fill="#0f172a"/>
    ` + eye(52, 60, 4.2) + eye(76, 60, 4.2) +
    `<path d="M44 52 L58 49 M70 49 L84 52" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>` +
    smile(57, 73, 15) + blush(42, 72, '#fdba74') + blush(86, 72, '#fdba74') +
    `<g transform="translate(64 104)">
      <rect x="-24" y="-9" width="48" height="18" rx="9" fill="#334155"/>
      <rect x="-17" y="-4" width="5" height="13" rx="2" fill="#e2e8f0"/>
      <rect x="-21.5" y="0" width="13" height="5" rx="2" fill="#e2e8f0"/>
      <circle cx="12" cy="-2" r="3" fill="#f87171"/><circle cx="18" cy="2" r="3" fill="#4ade80"/><circle cx="12" cy="5" r="3" fill="#facc15"/>
    </g>`
  );

  // 22. 황금 트로피
  ART.trophy = svgWrap(
    bg('#fde68a', '#92400e') +
    `<defs>
      <linearGradient id="trCup" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7cc"/><stop offset=".45" stop-color="#facc15"/><stop offset="1" stop-color="#b45309"/></linearGradient>
      <linearGradient id="trBase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a16207"/><stop offset="1" stop-color="#422006"/></linearGradient>
    </defs>
    <path d="M34 26 C14 26 8 48 30 58" stroke="#f59e0b" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M94 26 C114 26 120 48 98 58" stroke="#f59e0b" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M34 18 H94 V44 C94 64 82 78 64 82 C46 78 34 64 34 44 Z" fill="url(#trCup)"/>
    <ellipse cx="64" cy="18" rx="30" ry="6" fill="#fef9c3"/>
    <rect x="58" y="82" width="12" height="14" fill="#d97706"/>
    <path d="M42 96 H86 L94 112 H34 Z" fill="url(#trBase)"/>
    <rect x="52" y="100" width="24" height="7" rx="2.5" fill="#fde047"/>
    <path d="M64 66 L67 72 L74 72.8 L69 77.4 L70.4 84.4 L64 81 L57.6 84.4 L59 77.4 L54 72.8 L61 72 Z" fill="#fef08a" stroke="#b45309" stroke-width="1.4"/>
    <path d="M42 28 C42 42 46 54 54 62" stroke="#ffffff" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/>
    ` + eye(52, 42, 4.4) + eye(76, 42, 4.4) + smile(57, 53, 14) + blush(43, 52, '#fde047') + blush(85, 52, '#fde047') +
    `<path d="M108 16 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" fill="#ffffff" opacity=".85"/>
    <path d="M16 76 l2.4 5.6 l5.6 2.4 l-5.6 2.4 l-2.4 5.6 l-2.4 -5.6 l-5.6 -2.4 l5.6 -2.4 Z" fill="#ffffff" opacity=".7"/>`
  );

  // 23. 미니 드래곤
  ART.dragon = svgWrap(
    bg('#a7f3d0', '#064e3b') +
    `<defs>
      <radialGradient id="drH" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#a7f3d0"/><stop offset=".55" stop-color="#10b981"/><stop offset="1" stop-color="#065f46"/></radialGradient>
    </defs>
    <path d="M28 58 L6 34 L26 34 L16 14 L44 40 Z" fill="#34d399"/>
    <path d="M100 58 L122 34 L102 34 L112 14 L84 40 Z" fill="#34d399"/>
    <path d="M44 36 L42 10 L60 30 Z" fill="#fde68a"/>
    <path d="M84 36 L86 10 L68 30 Z" fill="#fde68a"/>
    <ellipse cx="64" cy="68" rx="38" ry="34" fill="url(#drH)"/>
    <ellipse cx="64" cy="84" rx="25" ry="16" fill="#d1fae5"/>
    <ellipse cx="56" cy="80" rx="2.6" ry="2" fill="#065f46"/><ellipse cx="72" cy="80" rx="2.6" ry="2" fill="#065f46"/>
    <path d="M30 96 q8 10 16 4 M98 96 q-8 10 -16 4" stroke="#065f46" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M104 96 q8 -10 16 -4 q4 6 -2 8 q-8 2 -14 -4 Z" fill="#fb923c"/>
    <ellipse cx="44" cy="42" rx="10" ry="6" transform="rotate(-24 44 42)" fill="#ffffff" opacity=".5"/>
    ` + eye(50, 62, 5) + eye(78, 62, 5) +
    `<path d="M56 88 q8 7 16 0" fill="none" stroke="#065f46" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M57 89 l3 6 l3 -5 Z" fill="#ffffff"/><path d="M68 89 l-3 6 l-3 -5 Z" fill="#ffffff"/>` + blush(40, 74, '#fda4af') + blush(88, 74, '#fda4af')
  );

  // 모두 오리지널 저작권 안전 캐릭터. 영토 색(hue)은 서로 겹치지 않게 배정한다.
  const AVATARS = [
    { id: 'apple',       label: '사과',       hue: 0,   palette: huePal(0) },
    { id: 'melon',       label: '메론',       hue: 72,  palette: huePal(72) },
    { id: 'watermelon',  label: '수박',       hue: 108, palette: huePal(108) },
    { id: 'strawberry',  label: '딸기',       hue: 306, palette: huePal(306) },
    { id: 'peach',       label: '복숭아',     hue: 324, palette: huePal(324) },
    { id: 'avocado',     label: '아보카도',   hue: 90,  palette: huePal(90) },
    { id: 'tteokbokki',  label: '떡볶이',     hue: 18,  palette: huePal(18) },
    { id: 'bungeoppang', label: '붕어빵',     hue: 54,  palette: huePal(54) },
    { id: 'gimbap',      label: '김밥',       hue: 126, palette: huePal(126) },
    { id: 'chicken',     label: '치킨',       hue: 342, palette: huePal(342) },
    { id: 'ramen',       label: '라면',       hue: 162, palette: huePal(162) },
    { id: 'donut',       label: '도넛',       hue: 288, palette: huePal(288) },
    { id: 'blockman',    label: '블록맨',     hue: 234, palette: huePal(234) },
    { id: 'popstar',     label: '팝스타',     hue: 252, palette: huePal(252) },
    { id: 'shiba',       label: '시바견',     hue: 36,  palette: huePal(36) },
    { id: 'kingcat',     label: '왕관 고양이', hue: 270, palette: huePal(270) },
    { id: 'penguin',     label: '아기 펭귄',   hue: 216, palette: huePal(216) },
    { id: 'astro',       label: '미니 우주인', hue: 198, palette: huePal(198) },
    { id: 'slime',       label: '슬라임',     hue: 144, palette: huePal(144) },
    { id: 'cloud',       label: '구름',       hue: 180, palette: huePal(180) },
    { id: 'champion',    label: '챔피언',     hue: 9,   palette: { main: hslToHex(9, 80, 46), side: hslToHex(9, 72, 30), trail: hslToHex(14, 95, 78), light: hslToHex(10, 88, 60) } },
    { id: 'trophy',      label: '황금 트로피', hue: 45,  palette: { main: hslToHex(47, 92, 55), side: hslToHex(43, 82, 38), trail: hslToHex(48, 96, 80), light: hslToHex(48, 94, 68) } },
    { id: 'dragon',      label: '미니 드래곤', hue: 117, palette: { main: hslToHex(132, 70, 44), side: hslToHex(132, 70, 29), trail: hslToHex(136, 85, 78), light: hslToHex(133, 75, 60) } },
  ];

  const svgUrl = id => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ART[id] || ART.cloud);
  const avatarById = id => AVATARS.find(a => a.id === id) || AVATARS[0];

  // 사진 아바타(로컬 전용, 기기 밖으로 나가지 않음: 방에 들어갈 때만 작은 썸네일 전송)
  const PHOTO_KEY = 'dio_photo_v1';
  const PALETTE_KEY = 'dio_photo_palette';

  function readPhoto() {
    try { return localStorage.getItem(PHOTO_KEY) || ''; } catch { return ''; }
  }
  function savePhoto(dataUrl) {
    try { localStorage.setItem(PHOTO_KEY, dataUrl || ''); } catch {}
  }

  window.DIO_AVATARS = {
    PALETTES,
    AVATARS,
    BOT_PALETTES,
    SVG: ART,
    svgUrl,
    avatarById,
    readPhoto,
    savePhoto,
    PHOTO_KEY,
    PALETTE_KEY,
  };
})();
