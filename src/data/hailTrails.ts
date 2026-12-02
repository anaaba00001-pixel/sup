import type { VenueType } from '../types';

export type HailTrailType = 'mountain' | 'wadi' | 'desert' | 'rock' | 'heritage' | 'family' | 'training' | 'mixed';
export type HailActivity = 'walk' | 'hiking' | 'trail_running' | 'mountain_biking' | 'climbing' | 'camping' | 'nature';
export type HailDifficulty = 'سهل' | 'متوسط' | 'صعب' | 'خبير' | 'قيد التحقق';
export const MISSING_PLACE_IMAGE = '/brand/missing-place.png';

export interface HailTrail {
  slug: string;
  name: string;
  area: string;
  distanceKm: number;
  difficulty: HailDifficulty;
  startPoint: string;
  elevationGainM: number | null;
  image: string;
  sourceUrl: string;
  gpxUrl?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  durationMinutes?: number;
  placeType?: VenueType;
  trailType?: HailTrailType;
  activities?: HailActivity[];
}

const FEATURED_HAIL_TRAILS = [
  { slug: 'uqda', name: 'مسار عقدة', area: 'عقدة، حائل', distanceKm: 5, difficulty: 'متوسط', startPoint: 'عقدة — تُحدّد النقطة الدقيقة بعد استيراد ملف GPX', elevationGainM: null, image: MISSING_PLACE_IMAGE, sourceUrl: 'https://spa.gov.sa/ar/w2736417' },
  { slug: 'abu-alhol', name: 'مسار أبو الهول', area: 'منطقة حائل', distanceKm: 5, difficulty: 'متوسط', startPoint: 'تُحدّد نقطة البداية بعد استيراد ملف GPX الموثّق', elevationGainM: null, image: MISSING_PLACE_IMAGE, sourceUrl: 'https://spa.gov.sa/ar/w2736417' },
  { slug: 'tawaran', name: 'مسار توارن', area: 'توارن، حائل', distanceKm: 6, difficulty: 'متوسط', startPoint: 'توارن — تُحدّد النقطة الدقيقة بعد استيراد ملف GPX', elevationGainM: null, image: MISSING_PLACE_IMAGE, sourceUrl: 'https://spa.gov.sa/ar/w2736417' },
] satisfies Omit<HailTrail, 'placeType' | 'trailType' | 'activities'>[];

export const HAIL_TRAILS: readonly HailTrail[] = FEATURED_HAIL_TRAILS.map((trail) => ({
  ...classifyTrail(trail.name),
  ...trail,
}));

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

function has(text: string, pattern: RegExp): boolean {
  return pattern.test(text);
}

function classifyTrail(text: string): Pick<HailTrail, 'placeType' | 'trailType' | 'activities'> {
  const heritage = has(text, /حاتم|زبيدة|نقوش|أثري|تراث|تاريخي/);
  const cave = has(text, /كهف|غار/);
  const desert = has(text, /صحراء|نفود|رمل|رملي|كثبان|داكار/);
  const wadi = has(text, /وادي|شعيب|شِعب|شعب|تلعة|سيل|شلال/);
  const rock = has(text, /فوهة|بركان|صخر|صخري|جرف|حافة|دارة/);
  const park = has(text, /منتزه|ممشى|حديقة/);
  const viewpoint = has(text, /إطلالة|مطل/);
  const environments = [desert, wadi, rock, cave].filter(Boolean).length;
  const placeType: VenueType = heritage ? 'heritage' : cave ? 'cave' : desert ? 'desert' : wadi ? 'wadi' : rock ? 'rock_formation' : park ? 'park' : viewpoint ? 'viewpoint' : 'hill';
  let trailType: HailTrailType = environments > 1 ? 'mixed' : heritage ? 'heritage' : desert ? 'desert' : wadi ? 'wadi' : rock || cave ? 'rock' : 'mountain';
  if (has(text, /عائلي|قصير|ممشى/)) trailType = 'family';
  if (has(text, /تدريب|شوط|اختبار|استطلاع/)) trailType = 'training';
  const activities: HailActivity[] = ['walk', 'hiking', 'nature'];
  if (has(text, /جري|شوط|تدريب/)) activities.push('trail_running');
  if (has(text, /دراج/)) activities.push('mountain_biking');
  if (has(text, /تسلق/)) activities.push('climbing');
  if (has(text, /تخييم/)) activities.push('camping');
  return { placeType, trailType, activities };
}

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
  const imageUses = new Map<string, number>();
  for (const row of rows) {
    const image = at(row, 'صورة الغلاف أو ملف الصور');
    if (image) imageUses.set(image, (imageUses.get(image) ?? 0) + 1);
  }
  return rows.filter((row) => at(row, 'اسم المكان أو الفرع')).map((row, index) => {
    const description = at(row, 'الوصف للزائر');
    const distance = numberFrom(at(row, 'مسافة المسار (كم)')) ?? describedNumber(description, [/(?:نحو|بطول|يمتد|المسار)\s*(\d+(?:[.,]\d+)?)\s*كم/, /(\d+(?:[.,]\d+)?)\s*كم/]);
    const gain = describedNumber(description, [/(?:صعود(?:ًا|ا)?\s*تراكمي|الصعود(?:\s*التراكمي)?)\s*(\d+(?:[.,]\d+)?)\s*(?:متر|م)/]);
    const difficulty: HailDifficulty = /خبير/.test(description) ? 'خبير' : /سهلة|سهل/.test(description) ? 'سهل' : /متوسطة|متوسط/.test(description) ? 'متوسط' : /صعبة|صعب/.test(description) ? 'صعب' : 'قيد التحقق';
    const latitude = numberFrom(at(row, 'خط العرض'));
    const longitude = numberFrom(at(row, 'خط الطول'));
    const sourceId = at(row, 'معرّف المصدر');
    const classification = classifyTrail([
      at(row, 'اسم المكان أو الفرع'),
      description,
      at(row, 'التصنيف في المصدر'),
    ].join(' '));
    return {
      ...classification,
      slug: sourceId || `hail-trail-${index + 1}`,
      name: at(row, 'اسم المكان أو الفرع'),
      area: at(row, 'العنوان') || 'منطقة حائل',
      distanceKm: distance ?? 0,
      difficulty,
      startPoint: latitude != null && longitude != null ? `${latitude.toFixed(6)}، ${longitude.toFixed(6)}` : at(row, 'وصف الوصول') || 'نقطة البداية قيد التحقق',
      elevationGainM: gain,
      image: imageUses.get(at(row, 'صورة الغلاف أو ملف الصور')) === 1 ? at(row, 'صورة الغلاف أو ملف الصور') : MISSING_PLACE_IMAGE,
      sourceUrl: at(row, 'المصدر أو جهة التأكيد') || at(row, 'رابط الخريطة المرجعي'),
      gpxUrl: at(row, 'رابط تنزيل GPX') || undefined,
      description,
      latitude: latitude ?? undefined,
      longitude: longitude ?? undefined,
      durationMinutes: numberFrom(at(row, 'مدة المسار (دقيقة)')) ?? undefined,
    };
  });
}
