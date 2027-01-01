/* 영역전개 io - 기본 마스코트 아바타 6종 + 내 폰 사진 로컬 아바타
 * 가족 사진/실명은 어디에도 포함되지 않는다.
 * 기본 아바타는 전부 코드로 그린 SVG(오프라인 동작, 외부 파일 없음).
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

  const EYES = '<circle cx="52" cy="68" r="4.6" fill="#1e293b"/><circle cx="76" cy="68" r="4.6" fill="#1e293b"/>';
  const SMILES = '<path d="M57 80 q7 7 14 0" fill="none" stroke="#1e293b" stroke-width="3.6" stroke-linecap="round"/>';
  const CHEEKS = '<circle cx="44" cy="77" r="4.4" fill="#fda4af" opacity=".8"/><circle cx="84" cy="77" r="4.4" fill="#fda4af" opacity=".8"/>';

  function svgWrap(inner) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">' + inner + '</svg>';
  }

  const SVG = {
    cloud: svgWrap(
      '<defs><radialGradient id="g" cx="35%" cy="25%" r="90%"><stop offset="0" stop-color="#60a5fa"/><stop offset="1" stop-color="#1d4ed8"/></radialGradient></defs>' +
      '<rect width="128" height="128" fill="url(#g)"/>' +
      '<g fill="#ffffff"><circle cx="40" cy="76" r="20"/><circle cx="64" cy="58" r="27"/><circle cx="90" cy="74" r="21"/><rect x="40" y="68" width="50" height="30" rx="15"/></g>' +
      EYES + SMILES + '<circle cx="42" cy="78" r="4.6" fill="#fca5a5" opacity=".9"/><circle cx="86" cy="78" r="4.6" fill="#fca5a5" opacity=".9"/>'
    ),
    flame: svgWrap(
      '<defs><radialGradient id="g" cx="35%" cy="25%" r="90%"><stop offset="0" stop-color="#f87171"/><stop offset="1" stop-color="#b91c1c"/></radialGradient></defs>' +
      '<rect width="128" height="128" fill="url(#g)"/>' +
      '<path d="M30 54 L36 22 L60 42 Z" fill="#ffffff"/><path d="M98 54 L92 22 L68 42 Z" fill="#ffffff"/>' +
      '<path d="M64 36 C90 36 104 56 104 76 C104 97 86 110 64 110 C42 110 24 97 24 76 C24 56 38 36 64 36 Z" fill="#ffffff"/>' +
      '<path d="M39 50 L42 32 L54 44 Z" fill="#fecaca"/><path d="M89 50 L86 32 L74 44 Z" fill="#fecaca"/>' +
      EYES + CHEEKS +
      '<path d="M61 79 L67 79 L64 83 Z" fill="#ef4444"/><path d="M58 85 q6 5 12 0" fill="none" stroke="#1e293b" stroke-width="3.2" stroke-linecap="round"/>'
    ),
    sprout: svgWrap(
      '<defs><radialGradient id="g" cx="35%" cy="25%" r="90%"><stop offset="0" stop-color="#4ade80"/><stop offset="1" stop-color="#15803d"/></radialGradient></defs>' +
      '<rect width="128" height="128" fill="url(#g)"/>' +
      '<path d="M64 46 C54 22 34 20 26 30 C34 46 50 52 64 50 Z" fill="#ffffff"/>' +
      '<path d="M64 46 C74 22 94 20 102 30 C94 46 78 52 64 50 Z" fill="#ffffff"/>' +
      '<path d="M64 48 L64 32" stroke="#bbf7d0" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="64" cy="78" r="35" fill="#ffffff"/>' +
      '<circle cx="52" cy="72" r="4.6" fill="#1e293b"/><circle cx="76" cy="72" r="4.6" fill="#1e293b"/>' +
      '<path d="M56 84 q8 7 16 0" fill="none" stroke="#1e293b" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle cx="43" cy="82" r="4.6" fill="#86efac" opacity=".9"/><circle cx="85" cy="82" r="4.6" fill="#86efac" opacity=".9"/>'
    ),
    star: svgWrap(
      '<defs><radialGradient id="g" cx="35%" cy="25%" r="90%"><stop offset="0" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></radialGradient></defs>' +
      '<rect width="128" height="128" fill="url(#g)"/>' +
      '<path d="M64 20 L78 48 L109 53 L87 76 L92 107 L64 93 L36 107 L41 76 L19 53 L50 48 Z" fill="#ffffff" stroke="#ffffff" stroke-width="7" stroke-linejoin="round"/>' +
      EYES + SMILES + CHEEKS.replace(/#fda4af/g, '#fcd34d')
    ),
    cat: svgWrap(
      '<defs><radialGradient id="g" cx="35%" cy="25%" r="90%"><stop offset="0" stop-color="#c084fc"/><stop offset="1" stop-color="#7e22ce"/></radialGradient></defs>' +
      '<rect width="128" height="128" fill="url(#g)"/>' +
      '<path d="M30 52 L34 22 L58 40 Z" fill="#ffffff"/><path d="M98 52 L94 22 L70 40 Z" fill="#ffffff"/>' +
      '<ellipse cx="64" cy="74" rx="40" ry="36" fill="#ffffff"/>' +
      '<path d="M39 46 L42 30 L54 42 Z" fill="#e9d5ff"/><path d="M89 46 L86 30 L74 42 Z" fill="#e9d5ff"/>' +
      EYES + CHEEKS +
      '<path d="M61 78 L67 78 L64 82 Z" fill="#a855f7"/>' +
      '<path d="M58 85 q6 5 12 0" fill="none" stroke="#1e293b" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M22 74 L36 77 M22 84 L36 83 M106 74 L92 77 M106 84 L92 83" stroke="#e9d5ff" stroke-width="3" stroke-linecap="round"/>'
    ),
    heart: svgWrap(
      '<defs><radialGradient id="g" cx="35%" cy="25%" r="90%"><stop offset="0" stop-color="#f472b6"/><stop offset="1" stop-color="#be185d"/></radialGradient></defs>' +
      '<rect width="128" height="128" fill="url(#g)"/>' +
      '<path d="M64 106 C30 84 20 62 20 48 C20 33 32 22 46 22 C55 22 61 27 64 35 C67 27 73 22 82 22 C96 22 108 33 108 48 C108 62 98 84 64 106 Z" fill="#ffffff"/>' +
      EYES + SMILES + CHEEKS
    ),
  };

  const AVATARS = [
    { id: 'cloud',  label: '구름',   palette: PALETTES.blue },
    { id: 'flame',  label: '여우',   palette: PALETTES.red },
    { id: 'sprout', label: '새싹',   palette: PALETTES.green },
    { id: 'star',   label: '별',     palette: PALETTES.amber },
    { id: 'cat',    label: '고양이', palette: PALETTES.purple },
    { id: 'heart',  label: '하트',   palette: PALETTES.pink },
  ];

  const BOT_PALETTES = [
    { main: '#14b8a6', side: '#0f766e', trail: '#99f6e4', light: '#2dd4bf' },
    { main: '#f97316', side: '#c2410c', trail: '#fdba74', light: '#fb923c' },
    { main: '#6366f1', side: '#4338ca', trail: '#a5b4fc', light: '#818cf8' },
    { main: '#06b6d4', side: '#0e7490', trail: '#a5f3fc', light: '#22d3ee' },
    { main: '#84cc16', side: '#4d7c0f', trail: '#d9f99d', light: '#a3e635' },
    { main: '#e11d48', side: '#9f1239', trail: '#fda4af', light: '#fb7185' },
  ];

  const svgUrl = id => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG[id]);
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
    SVG,
    svgUrl,
    avatarById,
    readPhoto,
    savePhoto,
    PHOTO_KEY,
    PALETTE_KEY,
  };
})();
