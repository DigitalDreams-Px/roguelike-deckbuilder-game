// Inkfall Archive — hand-drawn inline SVG creatures.
// No image files: each ink-born thing is a small vector sketch built
// from the enemy's hue, so the whole bestiary ships as text.

function eyes(x1, x2, y, r, fill) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="${fill || '#fff8e7'}"/>` +
    `<circle cx="${x2}" cy="${y}" r="${r}" fill="${fill || '#fff8e7'}"/>` +
    `<circle cx="${x1}" cy="${y}" r="${r * 0.45}" fill="#14161f"/>` +
    `<circle cx="${x2}" cy="${y}" r="${r * 0.45}" fill="#14161f"/>`;
}

const SHAPES = {
  moth(h) {
    return `<ellipse cx="38" cy="52" rx="34" ry="20" fill="${h}" opacity="0.75" transform="rotate(-24 38 52)"/>
      <ellipse cx="102" cy="52" rx="34" ry="20" fill="${h}" opacity="0.75" transform="rotate(24 102 52)"/>
      <ellipse cx="70" cy="66" rx="15" ry="26" fill="${h}"/>
      <path d="M62 44 Q50 22 38 18 M78 44 Q90 22 102 18" stroke="${h}" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${eyes(64, 76, 56, 5)}`;
  },
  imp(h) {
    return `<path d="M44 40 L30 12 L56 30 Z" fill="${h}"/><path d="M96 40 L110 12 L84 30 Z" fill="${h}"/>
      <circle cx="70" cy="62" r="34" fill="${h}"/>
      <path d="M52 78 Q70 92 88 78" stroke="#14161f" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M58 82 L62 92 L66 83 M76 83 L80 92 L84 82" fill="#fff8e7"/>
      ${eyes(57, 83, 56, 7)}`;
  },
  golem(h) {
    return `<rect x="34" y="34" width="72" height="66" rx="10" fill="${h}"/>
      <rect x="34" y="34" width="72" height="14" fill="#000" opacity="0.18"/>
      <rect x="14" y="48" width="22" height="46" rx="9" fill="${h}" opacity="0.85"/>
      <rect x="104" y="48" width="22" height="46" rx="9" fill="${h}" opacity="0.85"/>
      <path d="M44 84 H96 M44 92 H84" stroke="#14161f" stroke-width="3" opacity="0.35"/>
      ${eyes(56, 84, 62, 6)}`;
  },
  wraith(h) {
    return `<path d="M70 14 Q106 30 102 72 L96 104 L84 88 L72 106 L60 88 L48 104 L40 72 Q34 30 70 14Z" fill="${h}" opacity="0.92"/>
      <ellipse cx="70" cy="78" rx="10" ry="14" fill="#14161f" opacity="0.75"/>
      ${eyes(56, 84, 52, 7, '#bfe9ff')}`;
  },
  spider(h) {
    let legs = '';
    for (let i = 0; i < 4; i++) {
      const y = 52 + i * 11;
      legs += `<path d="M46 ${y} Q18 ${y - 16} 10 ${y + 14}" stroke="${h}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      legs += `<path d="M94 ${y} Q122 ${y - 16} 130 ${y + 14}" stroke="${h}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }
    return `${legs}<ellipse cx="70" cy="72" rx="30" ry="34" fill="${h}"/>
      <circle cx="70" cy="44" r="17" fill="${h}"/>
      <path d="M60 54 L64 66 L68 55 M74 55 L78 66 L82 54" fill="#fff8e7"/>
      ${eyes(63, 77, 42, 4.5)}`;
  },
  cataloguer(h) {
    return `<rect x="38" y="26" width="64" height="80" rx="8" fill="${h}"/>
      <rect x="38" y="26" width="64" height="16" fill="#000" opacity="0.22"/>
      <rect x="52" y="72" width="36" height="6" rx="3" fill="#fff8e7" opacity="0.8"/>
      <rect x="52" y="84" width="26" height="6" rx="3" fill="#fff8e7" opacity="0.55"/>
      <path d="M38 58 L16 84 M102 58 L124 40" stroke="${h}" stroke-width="9" stroke-linecap="round"/>
      ${eyes(58, 82, 54, 6)}`;
  },
  hound(h) {
    return `<path d="M40 34 L28 8 L54 24 Z" fill="${h}"/><path d="M92 30 L104 6 L110 34 Z" fill="${h}"/>
      <ellipse cx="70" cy="64" rx="38" ry="34" fill="${h}"/>
      <ellipse cx="70" cy="82" rx="20" ry="14" fill="#000" opacity="0.16"/>
      <path d="M54 88 L58 98 L63 89 M78 89 L83 98 L87 88" fill="#fff8e7"/>
      ${eyes(54, 86, 54, 6)}`;
  },
  crane(h) {
    return `<path d="M70 96 L30 40 L66 58 L96 18 L84 60 L122 52 L84 78 Z" fill="${h}"/>
      <path d="M70 96 L66 58 L84 78 Z" fill="#000" opacity="0.14"/>
      <circle cx="92" cy="30" r="4" fill="#14161f"/>
      <path d="M96 18 L118 12 L100 26Z" fill="#e4572e"/>`;
  },
  wyrm(h) {
    return `<path d="M22 100 Q22 44 70 38 Q118 44 118 100 L100 100 Q100 62 70 58 Q40 62 40 100Z" fill="${h}"/>
      <path d="M40 78 H100 M42 90 H98" stroke="#fff8e7" stroke-width="4" opacity="0.5"/>
      <path d="M52 40 L46 16 L66 32 M88 40 L94 16 L74 32" fill="${h}"/>
      ${eyes(56, 84, 50, 6)}`;
  },
  redactor(h) {
    return `<rect x="34" y="20" width="72" height="88" rx="12" fill="${h}"/>
      <rect x="46" y="44" width="48" height="13" rx="3" fill="#000"/>
      <rect x="46" y="66" width="34" height="10" rx="3" fill="#000" opacity="0.85"/>
      <rect x="46" y="84" width="42" height="10" rx="3" fill="#000" opacity="0.7"/>
      <circle cx="58" cy="50" r="3.5" fill="#ff5a4e"/><circle cx="82" cy="50" r="3.5" fill="#ff5a4e"/>`;
  },
  librarian(h) {
    return `<path d="M70 10 Q108 26 104 78 L112 112 L28 112 L36 78 Q32 26 70 10Z" fill="${h}"/>
      <path d="M36 78 Q70 96 104 78 L112 112 L28 112Z" fill="#000" opacity="0.22"/>
      <circle cx="70" cy="46" r="22" fill="#cfe8df"/>
      <path d="M48 40 Q70 22 92 40 L92 30 Q70 12 48 30Z" fill="#123b3a"/>
      <circle cx="61" cy="46" r="9" fill="none" stroke="#d9b45b" stroke-width="3"/>
      <circle cx="79" cy="46" r="9" fill="none" stroke="#d9b45b" stroke-width="3"/>
      <circle cx="61" cy="46" r="2.6" fill="#14161f"/><circle cx="79" cy="46" r="2.6" fill="#14161f"/>
      <path d="M63 60 Q70 56 77 60" stroke="#14161f" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="54" y="76" width="32" height="22" rx="3" fill="#7a3b2e" transform="rotate(-6 70 87)"/>
      <rect x="58" y="79" width="24" height="4" fill="#f3e5c3" transform="rotate(-6 70 87)"/>`;
  },
  archivist(h) {
    return `<path d="M70 16 Q100 30 96 74 L102 110 L38 110 L44 74 Q40 30 70 16Z" fill="${h}"/>
      <circle cx="70" cy="44" r="19" fill="#f2c99a"/>
      <path d="M50 42 Q52 18 70 16 Q90 18 90 44 Q80 30 70 31 Q58 30 50 42Z" fill="#4a2f28"/>
      <circle cx="63" cy="45" r="2.6" fill="#14161f"/><circle cx="77" cy="45" r="2.6" fill="#14161f"/>
      <path d="M64 55 Q70 59 76 55" stroke="#14161f" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M44 74 L20 92 M96 74 L120 58" stroke="${h}" stroke-width="10" stroke-linecap="round"/>
      <path d="M112 44 L128 34 L124 58 L110 62Z" fill="#f3e5c3"/>
      <path d="M116 48 L124 43" stroke="#8a6d3b" stroke-width="2.4"/>`;
  },
};

export function creatureSvg(kind, hue, size) {
  const draw = SHAPES[kind] || SHAPES.moth;
  const s = size || 140;
  return `<svg viewBox="0 0 140 120" width="${s}" height="${Math.round(s * 0.857)}" aria-hidden="true">${draw(hue)}</svg>`;
}

export function heroSvg(size) {
  return creatureSvg('archivist', '#2e6f8e', size || 150);
}
