// "Celly / سيلي": the original smiling-cell mascot.
let n = 0;
export function mascotSVG(mood = 'happy') {
  const id = 'm' + (++n);
  const mouth = mood === 'cheer'
    ? '<path d="M52 76 q12 14 24 0 z" fill="#7a2147"/><path d="M57 80 q7 5 14 0" fill="#ff8fb0"/>'
    : mood === 'think'
      ? '<path d="M56 79 q8 -3 16 1" stroke="#7a2147" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
      : '<path d="M53 75 q11 11 22 0" stroke="#7a2147" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
  const extra = mood === 'cheer'
    ? '<g fill="#ffc94a"><path d="M14 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M110 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>'
    : mood === 'think' ? '<circle cx="108" cy="22" r="4" fill="#c7b8ff"/><circle cx="116" cy="12" r="6" fill="#c7b8ff"/>' : '';
  return `<svg viewBox="0 0 128 128" role="img" aria-label="Celly">
  <defs>
    <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ccc"/><stop offset=".6" stop-color="#c3a3ff"/><stop offset="1" stop-color="#5fe0d3"/></linearGradient>
    <radialGradient id="${id}n" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffe6f2"/></radialGradient>
  </defs>
  ${extra}
  <path d="M64 12c26 0 50 18 50 49 0 30-21 55-50 55S14 92 14 62c0-29 22-50 50-50z" fill="url(#${id}g)"/>
  <path d="M64 12c26 0 50 18 50 49 0 30-21 55-50 55S14 92 14 62c0-29 22-50 50-50z" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="5"/>
  <ellipse cx="40" cy="34" rx="12" ry="7" fill="#fff" opacity=".35" transform="rotate(-25 40 34)"/>
  <circle cx="92" cy="40" r="10" fill="url(#${id}n)" opacity=".9"/><circle cx="94" cy="38" r="3.5" fill="#c3a3ff"/>
  <ellipse cx="30" cy="88" rx="5" ry="3" fill="#fff" opacity=".55"/><ellipse cx="98" cy="90" rx="4" ry="2.5" fill="#fff" opacity=".55"/>
  <g>
    <ellipse cx="50" cy="60" rx="7.5" ry="9" fill="#2b1840"/><ellipse cx="78" cy="60" rx="7.5" ry="9" fill="#2b1840"/>
    <circle cx="52.5" cy="56.5" r="3" fill="#fff"/><circle cx="80.5" cy="56.5" r="3" fill="#fff"/>
    <circle cx="48" cy="63" r="1.3" fill="#fff"/><circle cx="76" cy="63" r="1.3" fill="#fff"/>
  </g>
  <ellipse cx="38" cy="73" rx="7" ry="4.2" fill="#ff6fa5" opacity=".45"/><ellipse cx="90" cy="73" rx="7" ry="4.2" fill="#ff6fa5" opacity=".45"/>
  ${mouth}
</svg>`;
}
