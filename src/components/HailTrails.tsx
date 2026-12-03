import { useEffect, useMemo, useState } from 'react';
import { HAIL_TRAILS, MISSING_PLACE_IMAGE, loadHailTrails, type HailActivity, type HailDifficulty, type HailTrail, type HailTrailType } from '../data/hailTrails';
import type { VenueType } from '../types';
import { SiteFooter, SiteHeader } from './SiteChrome';
import { openMapWith } from '../lib/mapIntent';
import { TrailPicker } from './TrailPicker';
import { TrailStartVerification } from './TrailStartVerification';
import { PILOT_TRAIL_SLUG, verifiedTrailStarts } from '../data/verifiedTrailStarts';

function TrailFacts({ distanceKm, difficulty, elevationGainM }: { distanceKm: number; difficulty: string; elevationGainM?: number | null }) {
  return <dl className="hail-trail-facts"><div><dt>المسافة</dt><dd>{distanceKm > 0 ? `${distanceKm.toLocaleString('ar-SA')} كم` : 'غير متوفرة'}</dd></div><div><dt>الصعوبة</dt><dd>{difficulty}</dd></div><div><dt>الصعود</dt><dd>{elevationGainM == null ? 'غير متوفر' : `${elevationGainM.toLocaleString('ar-SA')} م`}</dd></div></dl>;
}

const TRAILS_PAGE_SIZE = 12;

type PlaceGroup = 'all' | 'mountains' | 'wadis' | 'rocks' | 'desert' | 'nature' | 'heritage' | 'facilities';
type DistanceFilter = 'all' | 'short' | 'medium' | 'long';
type RangeFilter = 'all' | 'low' | 'medium' | 'high';

const PLACE_GROUPS: { id: PlaceGroup; label: string; types: VenueType[] }[] = [
  { id: 'all', label: 'الكل', types: [] },
  { id: 'mountains', label: 'جبال ومرتفعات', types: ['hill', 'viewpoint'] },
  { id: 'wadis', label: 'أودية وشِعاب', types: ['wadi'] },
  { id: 'rocks', label: 'صخور وكهوف', types: ['rock_formation', 'cave'] },
  { id: 'desert', label: 'نفود وصحراء', types: ['desert'] },
  { id: 'nature', label: 'منتزهات ومواقع طبيعية', types: ['park'] },
  { id: 'heritage', label: 'تراث وآثار', types: ['heritage'] },
  { id: 'facilities', label: 'مرافق وخدمات', types: ['facility', 'carpark', 'bridge', 'stairs', 'hdb_block'] },
];

const TRAIL_TYPE_LABEL: Record<HailTrailType, string> = {
  mountain: 'مسار جبلي', wadi: 'مسار وادٍ', desert: 'مسار صحراوي أو رملي', rock: 'مسار صخري',
  heritage: 'مسار تراثي', family: 'مسار عائلي قصير', training: 'مسار تدريبي', mixed: 'مسار متعدد البيئات',
};
const ACTIVITY_LABEL: Record<HailActivity, string> = {
  walk: 'مشي', hiking: 'هايكنق', trail_running: 'جري جبلي', mountain_biking: 'دراجات جبلية',
  climbing: 'تسلق', camping: 'تخييم', nature: 'تصوير ومشاهدة طبيعة',
};
const ACTIVITIES = Object.keys(ACTIVITY_LABEL) as HailActivity[];
const DIFFICULTIES: HailDifficulty[] = ['سهل', 'متوسط', 'صعب', 'خبير', 'قيد التحقق'];

function placeKey(name: string): string {
  return name
    .replace(/^مسار\s+/, '')
    .replace(/\s*[–—-]\s*جبل السمراء.*$/, '')
    .trim()
    .toLocaleLowerCase('ar');
}

function sourceLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return host.includes('wikiloc') ? 'Wikiloc' : host.includes('spa.gov') ? 'وكالة الأنباء السعودية' : host;
  } catch {
    return 'المصدر المرفق';
  }
}

export function HailTrails() {
  const [trails, setTrails] = useState<readonly HailTrail[]>(HAIL_TRAILS);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(TRAILS_PAGE_SIZE);
  const [placeGroup, setPlaceGroup] = useState<PlaceGroup>('all');
  const [activity, setActivity] = useState<HailActivity | 'all'>('all');
  const [difficulty, setDifficulty] = useState<HailDifficulty | 'all'>('all');
  const [distance, setDistance] = useState<DistanceFilter>('all');
  const [duration, setDuration] = useState<RangeFilter>('all');
  const [gain, setGain] = useState<RangeFilter>('all');
  const [availability, setAvailability] = useState<'all' | 'photo' | 'start'>('all');
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);
  useEffect(() => {
    let cancelled = false;
    void loadHailTrails().then((rows) => { if (!cancelled) setTrails(rows); }).catch(() => { if (!cancelled) setLoadError(true); });
    return () => { cancelled = true; };
  }, []);
  const selectedSlug = hash.startsWith('#trail/') ? decodeURIComponent(hash.slice('#trail/'.length)) : null;
  const selected = selectedSlug ? trails.find((trail) => trail.slug === selectedSlug) ?? null : null;
  const isVerificationPilot = selected?.slug === PILOT_TRAIL_SLUG;
  const verifiedStart = isVerificationPilot ? verifiedTrailStarts[PILOT_TRAIL_SLUG] : undefined;
  const startLatitude = verifiedStart?.latitude ?? selected?.latitude;
  const startLongitude = verifiedStart?.longitude ?? selected?.longitude;
  const visibleTrails = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('ar');
    const groupTypes = PLACE_GROUPS.find((group) => group.id === placeGroup)?.types ?? [];
    return trails.filter((trail) => {
      if (needle && !`${trail.name} ${trail.area} ${trail.description ?? ''}`.toLocaleLowerCase('ar').includes(needle)) return false;
      if (groupTypes.length && !groupTypes.includes(trail.placeType ?? 'hill')) return false;
      if (activity !== 'all' && !trail.activities?.includes(activity)) return false;
      if (difficulty !== 'all' && trail.difficulty !== difficulty) return false;
      if (distance === 'short' && !(trail.distanceKm > 0 && trail.distanceKm < 3)) return false;
      if (distance === 'medium' && !(trail.distanceKm >= 3 && trail.distanceKm <= 7)) return false;
      if (distance === 'long' && !(trail.distanceKm > 7)) return false;
      if (duration === 'low' && !(trail.durationMinutes != null && trail.durationMinutes < 60)) return false;
      if (duration === 'medium' && !(trail.durationMinutes != null && trail.durationMinutes >= 60 && trail.durationMinutes <= 180)) return false;
      if (duration === 'high' && !(trail.durationMinutes != null && trail.durationMinutes > 180)) return false;
      if (gain === 'low' && !(trail.elevationGainM != null && trail.elevationGainM < 150)) return false;
      if (gain === 'medium' && !(trail.elevationGainM != null && trail.elevationGainM >= 150 && trail.elevationGainM <= 400)) return false;
      if (gain === 'high' && !(trail.elevationGainM != null && trail.elevationGainM > 400)) return false;
      if (availability === 'photo' && trail.image === MISSING_PLACE_IMAGE) return false;
      if (availability === 'start' && (trail.latitude == null || trail.longitude == null)) return false;
      return true;
    });
  }, [activity, availability, difficulty, distance, duration, gain, placeGroup, query, trails]);
  useEffect(() => setVisibleCount(TRAILS_PAGE_SIZE), [activity, availability, difficulty, distance, duration, gain, placeGroup, query]);
  const shownTrails = visibleTrails.slice(0, visibleCount);
  const groupedTrails = useMemo(() => {
    const groups = new Map<string, HailTrail[]>();
    for (const trail of shownTrails) {
      const key = placeKey(trail.name);
      groups.set(key, [...(groups.get(key) ?? []), trail]);
    }
    return [...groups.values()].map((recordings) => ({ trail: recordings[0], recordings }));
  }, [shownTrails]);
  const selectedRecordings = selected ? trails.filter((trail) => placeKey(trail.name) === placeKey(selected.name)) : [];
  return (
    <div className="home hail-catalog">
      <SiteHeader sticky />
      <main className="home-shell hail-catalog-main">
        {selected ? (
          <article className="hail-trail-detail">
            <a className="hail-back" href="#trails">العودة إلى جميع المسارات</a>
            <div className="hail-detail-title">
              <p className="hail-eyebrow">{selected.area}</p>
              <h1>{selected.name}</h1>
            </div>
            <div className="hail-detail-image"><img src={selected.image} alt={selected.image === MISSING_PLACE_IMAGE ? `صورة توضيحية لـ ${selected.name}` : selected.name} onError={(event) => { if (!event.currentTarget.src.endsWith(MISSING_PLACE_IMAGE)) event.currentTarget.src = MISSING_PLACE_IMAGE; }} />{selected.image === MISSING_PLACE_IMAGE && <span className="illustrative-badge">صورة توضيحية</span>}</div>
            <div className="hail-detail-body">
              <TrailFacts distanceKm={selected.distanceKm} difficulty={selected.difficulty} elevationGainM={selected.elevationGainM} />
              {selected.description && <section className="hail-detail-description"><h2>وصف المسار</h2><p>{selected.description}</p></section>}
              <section className="hail-detail-access" aria-labelledby="trail-access-title">
                <h2 id="trail-access-title">المصدر وطريقة الوصول</h2>
              <dl className="hail-detail-list">
                <div>
                  <dt>نقطة البداية</dt>
                  <dd>{verifiedStart ? <bdi dir="ltr">{verifiedStart.latitude}, {verifiedStart.longitude}</bdi> : selected.startPoint}</dd>
                  {isVerificationPilot && (verifiedStart ? (
                    <small>نقطة بداية مؤكدة ميدانيًا · آخر مراجعة <time dateTime={verifiedStart.reviewedOn}>{verifiedStart.reviewedOn}</time></small>
                  ) : (
                    <small>من بيانات التسجيل · التحقق الميداني قيد الانتظار</small>
                  ))}
                </div>
                {selected.durationMinutes != null && <div><dt>المدة</dt><dd>{selected.durationMinutes.toLocaleString('ar-SA')} دقيقة</dd></div>}
              </dl>
              {isVerificationPilot && <TrailStartVerification key={selected.slug} trail={selected} />}
              <div className="hail-detail-actions">
                <a className="btn btn-light" href={selected.sourceUrl} target="_blank" rel="noreferrer">مصدر المعلومات</a>
                {startLatitude != null && startLongitude != null && <a className="btn btn-dark" href={`https://www.google.com/maps/dir/?api=1&destination=${startLatitude},${startLongitude}`} target="_blank" rel="noreferrer">الاتجاهات إلى نقطة البداية</a>}
              </div>
              </section>
              {selectedRecordings.length > 1 && <section className="hail-recordings"><h2>تسجيلات هذا المكان</h2><p>لكل تسجيل مسافة ونقطة بداية بحسب مصدره.</p>{selectedRecordings.map((recording) => <article key={recording.slug}><strong>{recording.distanceKm > 0 ? `${recording.distanceKm.toLocaleString('ar-SA')} كم` : 'مسافة غير موثقة'}</strong><span>{sourceLabel(recording.sourceUrl)} · البداية: {recording.startPoint} · {recording.trailType ? TRAIL_TYPE_LABEL[recording.trailType] : 'نوع المسار قيد التحقق'}</span><a href={`#trail/${recording.slug}`}>عرض التسجيل</a></article>)}</section>}
            </div>
          </article>
        ) : (
          <>
            <header className="hail-catalog-heading">
              <p className="hail-eyebrow">دليل محلي يعمل من دون إذن الموقع</p><h1>مسارات الهايكنق في حائل</h1>
              <p>{trails.length.toLocaleString('ar-SA')} مسارًا مراجعًا يمكنك تصفحها محليًا، ثم افتح الخريطة فقط عندما تحتاجها.</p>
              <div className="hail-catalog-actions"><a className="btn btn-light" href="#map">خريطة الأماكن</a><button className="btn btn-light" type="button" onClick={() => openMapWith({ kind: 'near-me' })}>بالقرب مني</button></div>
            </header>
            <TrailPicker trails={trails} />
            <section className="hail-all-trails" aria-labelledby="all-trails-title">
              <h2 id="all-trails-title">جميع المسارات</h2>
              <label className="hail-trail-search"><span>ابحث في المسارات</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="مثال: عقدة أو توارن" /></label>
              <details className="hail-filters">
                <summary>تصفية</summary>
                <div className="hail-filter-grid">
                  <label>المسافة<select value={distance} onChange={(event) => setDistance(event.target.value as DistanceFilter)}><option value="all">كل المسافات</option><option value="short">أقل من 3 كم</option><option value="medium">من 3 إلى 7 كم</option><option value="long">أكثر من 7 كم</option></select></label>
                  <label>الصعوبة<select value={difficulty} onChange={(event) => setDifficulty(event.target.value as HailDifficulty | 'all')}><option value="all">كل المستويات</option>{DIFFICULTIES.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
                  <label>نوع المكان<select value={placeGroup} onChange={(event) => setPlaceGroup(event.target.value as PlaceGroup)}>{PLACE_GROUPS.map((group) => <option key={group.id} value={group.id}>{group.label}</option>)}</select></label>
                  <label>النشاط<select value={activity} onChange={(event) => setActivity(event.target.value as HailActivity | 'all')}><option value="all">كل الأنشطة</option>{ACTIVITIES.map((item) => <option key={item} value={item}>{ACTIVITY_LABEL[item]}</option>)}</select></label>
                  <label>المدة<select value={duration} onChange={(event) => setDuration(event.target.value as RangeFilter)}><option value="all">كل المدد</option><option value="low">أقل من ساعة</option><option value="medium">من ساعة إلى 3 ساعات</option><option value="high">أكثر من 3 ساعات</option></select></label>
                  <label>مقدار الصعود<select value={gain} onChange={(event) => setGain(event.target.value as RangeFilter)}><option value="all">كل الارتفاعات</option><option value="low">خفيف، أقل من 150 م</option><option value="medium">متوسط، 150–400 م</option><option value="high">مرتفع، أكثر من 400 م</option></select></label>
                  <label>التوفر<select value={availability} onChange={(event) => setAvailability(event.target.value as typeof availability)}><option value="all">الكل</option><option value="photo">توجد صورة موثقة</option><option value="start">نقطة بداية موثقة</option></select></label>
                </div>
              </details>
            </section>
            {loadError && <p className="hail-verification-note" role="alert">تعذّر تحميل الملف الكامل؛ تُعرض المسارات الأساسية مؤقتًا.</p>}
            <section className="hail-trail-grid" aria-label="قائمة مسارات حائل">
              {groupedTrails.map(({ trail, recordings }) => <article className="hail-trail-card" key={placeKey(trail.name)}>
                <a className="hail-card-image" href={`#trail/${trail.slug}`}><img src={trail.image} alt={trail.image === MISSING_PLACE_IMAGE ? `صورة توضيحية لـ ${trail.name}` : trail.name} onError={(event) => { if (!event.currentTarget.src.endsWith(MISSING_PLACE_IMAGE)) event.currentTarget.src = MISSING_PLACE_IMAGE; }} />{trail.image === MISSING_PLACE_IMAGE && <span className="illustrative-badge">صورة توضيحية</span>}</a>
                <div className="hail-trail-card-body"><p className="hail-eyebrow">{trail.area}</p><h2><a href={`#trail/${trail.slug}`}>{trail.name}</a></h2>{trail.trailType && <p className="hail-trail-type">{TRAIL_TYPE_LABEL[trail.trailType]}</p>}<TrailFacts distanceKm={trail.distanceKm} difficulty={trail.difficulty} elevationGainM={trail.elevationGainM} />{recordings.length > 1 && <p className="hail-recording-count">{recordings.length.toLocaleString('ar-SA')} تسجيلات مستقلة لهذا المكان</p>}<a className="hail-card-link" href={`#trail/${trail.slug}`}>عرض التفاصيل</a></div>
              </article>)}
            </section>
            {visibleCount < visibleTrails.length && <div className="hail-load-more"><button className="btn btn-light" type="button" onClick={() => setVisibleCount((count) => count + TRAILS_PAGE_SIZE)}>تحميل المزيد</button></div>}
            {visibleTrails.length === 0 && <p className="hail-verification-note">ما أضفنا أماكن لهذه الفئة بعد.</p>}
            <p className="hail-verification-note">تجدين مصدر كل مسار في صفحته. تظهر الصعوبة ونقطة البداية عند توفر بيانات موثقة.</p>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
