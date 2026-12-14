// رسوم «مستمسكات» الأصلية — SVG مرسوم يدوياً، كل البطاقات فيها وهمية ولا تحمل أي بيانات حقيقية.
// الحركة بخصائص transform و opacity فقط، وتتوقف عند تفعيل تقليل الحركة.

const defs = (p, a, b) => `<defs>
  <linearGradient id="${p}g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
  <linearGradient id="${p}sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <filter id="${p}ds" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0b2a22" flood-opacity=".22"/></filter>
</defs>`;

// بطاقة هوية وهمية: صورة ظلية وخطوط بدل النصوص
const card = (x, y, w, h, fill, rot = 0, accent = '#fff') => `<g transform="translate(${x} ${y}) rotate(${rot})">
  <rect width="${w}" height="${h}" rx="${h * .12}" fill="${fill}"/>
  <rect width="${w}" height="${h}" rx="${h * .12}" fill="#fff" opacity=".12"/>
  <circle cx="${w * .2}" cy="${h * .45}" r="${h * .17}" fill="${accent}" opacity=".85"/>
  <path d="M${w * .1} ${h * .82} q${w * .1} -${h * .2} ${w * .2} 0" fill="${accent}" opacity=".85"/>
  <rect x="${w * .42}" y="${h * .28}" width="${w * .45}" height="${h * .08}" rx="${h * .04}" fill="${accent}" opacity=".9"/>
  <rect x="${w * .42}" y="${h * .46}" width="${w * .34}" height="${h * .07}" rx="${h * .035}" fill="${accent}" opacity=".6"/>
  <rect x="${w * .42}" y="${h * .62}" width="${w * .4}" height="${h * .07}" rx="${h * .035}" fill="${accent}" opacity=".6"/>
</g>`;

export const ART = {
  // الطابعة: ورقة A4 تخرج وعليها المستمسكات مصفوفة
  print: () => `<svg class="art" viewBox="0 0 240 190" aria-hidden="true">${defs('pr', '#1f2a37', '#0b1220')}
    <g class="float-slow">${card(6, 26, 74, 48, '#10B981', -12)}${card(18, 66, 74, 48, '#3B82F6', -4)}</g>
    <g class="paper-out">
      <rect x="92" y="8" width="96" height="104" rx="6" fill="#fff" filter="url(#prds)"/>
      <rect x="100" y="16" width="38" height="24" rx="3" fill="#10B981" opacity=".85"/><rect x="142" y="16" width="38" height="24" rx="3" fill="#3B82F6" opacity=".8"/>
      <rect x="100" y="44" width="38" height="24" rx="3" fill="#8B5CF6" opacity=".75"/><rect x="142" y="44" width="18" height="60" rx="3" fill="#F59E0B" opacity=".75"/>
      <rect x="100" y="74" width="36" height="4" rx="2" fill="#94a3b8"/><rect x="100" y="84" width="28" height="4" rx="2" fill="#cbd5e1"/>
    </g>
    <g filter="url(#prds)">
      <rect x="70" y="96" width="160" height="64" rx="16" fill="url(#prg1)"/>
      <rect x="70" y="96" width="160" height="64" rx="16" fill="url(#prsh)" opacity=".5"/>
      <rect x="84" y="112" width="132" height="10" rx="5" fill="#0b1220"/>
      <circle cx="200" cy="142" r="4" fill="#34D399" class="blink"/><circle cx="186" cy="142" r="4" fill="#64748b"/>
      <rect x="86" y="138" width="60" height="6" rx="3" fill="#334155"/>
    </g>
    <rect x="82" y="160" width="136" height="8" rx="4" fill="#0b1220" opacity=".18"/>
  </svg>`,

  // الماسح: هاتف بإطار مسح وشعاع يتحرك على بطاقة وهمية
  scan: () => `<svg class="art" viewBox="0 0 200 170" aria-hidden="true">${defs('sc', '#0e7490', '#06B6D4')}
    <g filter="url(#scds)"><rect x="46" y="6" width="108" height="158" rx="20" fill="#0f172a"/><rect x="53" y="16" width="94" height="138" rx="14" fill="#13263a"/></g>
    ${card(62, 56, 76, 50, '#0891b2', 0, '#cffafe')}
    <g class="corners" stroke="#5EEAD4" stroke-width="4" fill="none" stroke-linecap="round">
      <path d="M58 60v-10h12"/><path d="M142 60v-10h-12"/><path d="M58 102v10h12"/><path d="M142 102v10h-12"/>
    </g>
    <rect class="beam" x="58" y="52" width="84" height="3" rx="1.5" fill="#5EEAD4"/>
    <rect class="beam" x="58" y="40" width="84" height="16" fill="#5EEAD4" opacity=".14"/>
    <circle cx="100" cy="140" r="7" fill="#fff" opacity=".9"/>
  </svg>`,

  // عثرت على مستمسك: بطاقة بشارة أمان تنتقل بين يدين
  found: () => `<svg class="art" viewBox="0 0 160 130" aria-hidden="true">${defs('fd', '#2563eb', '#3B82F6')}
    <circle cx="80" cy="66" r="52" fill="#3B82F6" opacity=".12"/>
    <path d="M8 96c16-6 30-4 44 6l14 10" stroke="#93c5fd" stroke-width="12" stroke-linecap="round" fill="none"/>
    <path d="M152 96c-16-6-30-4-44 6l-14 10" stroke="#60a5fa" stroke-width="12" stroke-linecap="round" fill="none"/>
    <g class="float-slow" filter="url(#fdds)">${card(42, 34, 76, 50, 'url(#fdg1)', -6)}</g>
    <g transform="translate(108 26)"><circle r="14" fill="#10B981"/><path d="M-6 0l4 4 8-8" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
  </svg>`,

  // فقدت مستمسكاً: خريطة ودبوس وعدسة بحث
  lost: () => `<svg class="art" viewBox="0 0 160 130" aria-hidden="true">${defs('ls', '#d97706', '#F59E0B')}
    <path d="M14 34l40-14 50 14 42-14v80l-42 14-50-14-40 14z" fill="#fde68a" opacity=".55"/>
    <path d="M54 20v80M104 34v80" stroke="#f59e0b" stroke-width="2" opacity=".5"/>
    <path d="M24 70c20-8 36 10 56-2s30-16 50-6" stroke="#f59e0b" stroke-width="3" stroke-dasharray="5 6" fill="none" opacity=".8"/>
    <g class="pin-bob"><path d="M118 24c-9 0-16 7-16 16 0 12 16 26 16 26s16-14 16-26c0-9-7-16-16-16z" fill="url(#lsg1)" filter="url(#lsds)"/><circle cx="118" cy="40" r="6" fill="#fff"/></g>
    <g filter="url(#lsds)"><circle cx="58" cy="76" r="22" fill="#fff" stroke="#b45309" stroke-width="7"/><path d="M74 92l16 16" stroke="#b45309" stroke-width="9" stroke-linecap="round"/>
      <rect x="45" y="68" width="26" height="16" rx="3" fill="#F59E0B" opacity=".75"/></g>
  </svg>`,

  // التذكير: تقويم بحلقات وجرس صغير
  remind: () => `<svg class="art" viewBox="0 0 160 130" aria-hidden="true">${defs('rm', '#7c3aed', '#8B5CF6')}
    <g filter="url(#rmds)"><rect x="20" y="20" width="106" height="96" rx="16" fill="#fff"/><rect x="20" y="20" width="106" height="28" rx="16" fill="url(#rmg1)"/><rect x="20" y="34" width="106" height="14" fill="url(#rmg1)"/></g>
    <g fill="#c4b5fd">${[0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => `<rect x="${32 + c * 22}" y="${58 + r * 13}" width="14" height="8" rx="3" opacity="${r === 2 && c === 2 ? 0 : .6}"/>`).join('')).join('')}</g>
    <rect x="74" y="82" width="18" height="12" rx="4" fill="#8B5CF6"/>
    <rect x="40" y="12" width="6" height="18" rx="3" fill="#4c1d95"/><rect x="100" y="12" width="6" height="18" rx="3" fill="#4c1d95"/>
    <g transform="translate(128 34)"><g class="bell"><path d="M-12 8v-8a12 12 0 0124 0v8l4 5h-32z" fill="#F59E0B" filter="url(#rmds)"/><circle cy="17" r="4" fill="#d97706"/><circle cx="10" cy="-10" r="5" fill="#ef4444"/></g></g>
  </svg>`,

  // الدليل: كتيبات متراكبة وعلامة
  guide: () => `<svg class="art" viewBox="0 0 160 130" aria-hidden="true">${defs('gd', '#047857', '#10B981')}
    <rect x="44" y="18" width="78" height="98" rx="10" fill="#5EEAD4" opacity=".45" transform="rotate(8 83 67)"/>
    <rect x="36" y="16" width="78" height="98" rx="10" fill="#a7f3d0" opacity=".8" transform="rotate(3 75 65)"/>
    <g filter="url(#gdds)"><rect x="30" y="14" width="78" height="98" rx="10" fill="url(#gdg1)"/><rect x="30" y="14" width="12" height="98" rx="6" fill="#065f46"/>
      <rect x="52" y="34" width="44" height="6" rx="3" fill="#ecfdf5"/><rect x="52" y="48" width="34" height="5" rx="2.5" fill="#a7f3d0"/><rect x="52" y="60" width="38" height="5" rx="2.5" fill="#a7f3d0"/>
      ${card(52, 74, 40, 26, '#ecfdf5', 0, '#10B981')}</g>
    <path d="M92 14v26l7-5 7 5V14z" fill="#F59E0B"/>
  </svg>`
};

// خلفية الرأس: بطاقات وهمية وزوايا مسح ونقوش أمان خفيفة
export const HEADER_BG = `<svg class="hbg" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g fill="none" stroke="#fff" stroke-width="1.4" opacity=".14">
    <rect x="-20" y="120" width="120" height="76" rx="12" transform="rotate(-14 40 158)"/>
    <rect x="300" y="20" width="120" height="76" rx="12" transform="rotate(12 360 58)"/>
    <rect x="250" y="140" width="96" height="60" rx="10" transform="rotate(-6 298 170)"/>
    <path d="M330 120v-14h14M384 120v-14h-14" stroke-width="2.5" stroke="#5EEAD4"/>
  </g>
  <circle cx="380" cy="-10" r="110" fill="#5EEAD4" opacity=".10"/><circle cx="-30" cy="230" r="120" fill="#06B6D4" opacity=".10"/>
</svg>`;
