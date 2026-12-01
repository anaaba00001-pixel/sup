export interface HailTrail {
  slug: string;
  name: string;
  area: string;
  distanceKm: number;
  difficulty: string;
  startPoint: string;
  elevationGainM: number | null;
  image: string;
  sourceUrl: string;
  gpxUrl?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  durationMinutes?: number;
}

export const HAIL_TRAILS: readonly HailTrail[] = [
  { slug: 'uqda', name: 'مسار عقدة', area: 'عقدة، حائل', distanceKm: 5, difficulty: 'قيد التحقق', startPoint: 'عقدة — تُحدّد النقطة الدقيقة بعد استيراد ملف GPX', elevationGainM: null, image: `${import.meta.env.BASE_URL}brand/missing-place.png`, sourceUrl: 'https://spa.gov.sa/ar/w2736417' },
  { slug: 'abu-alhol', name: 'مسار أبو الهول', area: 'منطقة حائل', distanceKm: 5, difficulty: 'قيد التحقق', startPoint: 'تُحدّد نقطة البداية بعد استيراد ملف GPX الموثّق', elevationGainM: null, image: `${import.meta.env.BASE_URL}brand/missing-place.png`, sourceUrl: 'https://spa.gov.sa/ar/w2736417' },
  { slug: 'tawaran', name: 'مسار توارن', area: 'توارن، حائل', distanceKm: 6, difficulty: 'قيد التحقق', startPoint: 'توارن — تُحدّد النقطة الدقيقة بعد استيراد ملف GPX', elevationGainM: null, image: `${import.meta.env.BASE_URL}brand/missing-place.png`, sourceUrl: 'https://spa.gov.sa/ar/w2736417' },
];

export function hailTrailFromHash(hash: string): HailTrail | null {
  if (!hash.startsWith('#trail/')) return null;
  const slug = decodeURIComponent(hash.slice('#trail/'.length));
  return HAIL_TRAILS.find((trail) => trail.slug === slug) ?? null;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += char;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const numberFrom = (value: string | undefined) => {
  const parsed = value ? Number(value.replace(',', '.')) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : null;
};

function describedNumber(description: string, patterns: RegExp[]): number | null {
  for (const pattern of patterns) {
    const match = description.match(pattern);
    if (match) return numberFrom(match[1]);
  }
  return null;
}

export async function loadHailTrails(): Promise<HailTrail[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/hail-trails.csv`);
  if (!response.ok) throw new Error('تعذّر تحميل ملف مسارات حائل');
  const rows = parseCsv(await response.text());
  const headers = rows.shift() ?? [];
  const at = (row: string[], name: string) => row[headers.indexOf(name)]?.trim() ?? '';
  return rows.filter((row) => at(row, 'اسم المكان أو الفرع')).map((row, index) => {
    const description = at(row, 'الوصف للزائر');
    const distance = numberFrom(at(row, 'مسافة المسار (كم)')) ?? describedNumber(description, [/(?:نحو|بطول|يمتد|المسار)\s*(\d+(?:[.,]\d+)?)\s*كم/, /(\d+(?:[.,]\d+)?)\s*كم/]);
    const gain = describedNumber(description, [/(?:صعود(?:ًا|ا)?\s*تراكمي|الصعود(?:\s*التراكمي)?)\s*(\d+(?:[.,]\d+)?)\s*(?:متر|م)/]);
    const difficulty = /سهلة|سهل/.test(description) ? 'سهل' : /متوسطة|متوسط/.test(description) ? 'متوسط' : /صعبة|صعب/.test(description) ? 'صعب' : 'قيد التحقق';
    const latitude = numberFrom(at(row, 'خط العرض'));
    const longitude = numberFrom(at(row, 'خط الطول'));
    const sourceId = at(row, 'معرّف المصدر');
    return {
      slug: sourceId || `hail-trail-${index + 1}`,
      name: at(row, 'اسم المكان أو الفرع'),
      area: at(row, 'العنوان') || 'منطقة حائل',
      distanceKm: distance ?? 0,
      difficulty,
      startPoint: latitude != null && longitude != null ? `${latitude.toFixed(6)}، ${longitude.toFixed(6)}` : at(row, 'وصف الوصول') || 'نقطة البداية قيد التحقق',
      elevationGainM: gain,
      image: at(row, 'صورة الغلاف أو ملف الصور') || `${import.meta.env.BASE_URL}brand/missing-place.png`,
      sourceUrl: at(row, 'المصدر أو جهة التأكيد') || at(row, 'رابط الخريطة المرجعي'),
      gpxUrl: at(row, 'رابط تنزيل GPX') || undefined,
      description,
      latitude: latitude ?? undefined,
      longitude: longitude ?? undefined,
      durationMinutes: numberFrom(at(row, 'مدة المسار (دقيقة)')) ?? undefined,
    };
  });
}
