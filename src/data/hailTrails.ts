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
