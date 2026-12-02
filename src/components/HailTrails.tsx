import { useEffect, useMemo, useState } from 'react';
import { HAIL_TRAILS, MISSING_PLACE_IMAGE, loadHailTrails, type HailTrail } from '../data/hailTrails';
import { SiteFooter, SiteHeader } from './SiteChrome';
import { openMapWith } from '../lib/mapIntent';

function TrailFacts({ distanceKm, difficulty, elevationGainM }: { distanceKm: number; difficulty: string; elevationGainM?: number | null }) {
  return <dl className="hail-trail-facts"><div><dt>المسافة</dt><dd>{distanceKm > 0 ? `${distanceKm.toLocaleString('ar-SA')} كم` : 'غير متوفرة'}</dd></div><div><dt>الصعوبة</dt><dd>{difficulty}</dd></div><div><dt>الصعود</dt><dd>{elevationGainM == null ? 'غير متوفر' : `${elevationGainM.toLocaleString('ar-SA')} م`}</dd></div></dl>;
}

const TRAILS_PAGE_SIZE = 12;

export function HailTrails() {
  const [trails, setTrails] = useState<readonly HailTrail[]>(HAIL_TRAILS);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(TRAILS_PAGE_SIZE);
  useEffect(() => {
    let cancelled = false;
    void loadHailTrails().then((rows) => { if (!cancelled) setTrails(rows); }).catch(() => { if (!cancelled) setLoadError(true); });
    return () => { cancelled = true; };
  }, []);
  const selectedSlug = window.location.hash.startsWith('#trail/') ? decodeURIComponent(window.location.hash.slice('#trail/'.length)) : null;
  const selected = selectedSlug ? trails.find((trail) => trail.slug === selectedSlug) ?? null : null;
  const visibleTrails = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('ar');
    return needle ? trails.filter((trail) => `${trail.name} ${trail.area} ${trail.description ?? ''}`.toLocaleLowerCase('ar').includes(needle)) : trails;
  }, [query, trails]);
  useEffect(() => setVisibleCount(TRAILS_PAGE_SIZE), [query]);
  const shownTrails = visibleTrails.slice(0, visibleCount);
  return (
    <div className="home hail-catalog">
      <SiteHeader sticky />
      <main className="home-shell hail-catalog-main">
        {selected ? (
          <article className="hail-trail-detail">
            <a className="hail-back" href="#trails">العودة إلى جميع المسارات</a>
            <img src={selected.image} alt={`مشهد توضيحي لـ ${selected.name}`} onError={(event) => { if (!event.currentTarget.src.endsWith(MISSING_PLACE_IMAGE)) event.currentTarget.src = MISSING_PLACE_IMAGE; }} />
            <div className="hail-detail-body">
              <p className="hail-eyebrow">{selected.area}</p><h1>{selected.name}</h1>
              {selected.description && <p>{selected.description}</p>}
              <TrailFacts distanceKm={selected.distanceKm} difficulty={selected.difficulty} elevationGainM={selected.elevationGainM} />
              <dl className="hail-detail-list">
                <div><dt>نقطة البداية</dt><dd>{selected.startPoint}</dd></div>
                <div><dt>مقدار الصعود</dt><dd>{selected.elevationGainM == null ? 'قيد التحقق من ملف المسار' : `${selected.elevationGainM.toLocaleString('ar-SA')} م`}</dd></div>
                {selected.durationMinutes != null && <div><dt>المدة</dt><dd>{selected.durationMinutes.toLocaleString('ar-SA')} دقيقة</dd></div>}
              </dl>
              <div className="hail-detail-actions">
                {selected.gpxUrl ? <a className="btn btn-dark" href={selected.gpxUrl} download>تنزيل GPX</a> : <span className="hail-gpx-pending">ملف GPX غير متوفر حاليًا</span>}
                <a className="btn btn-light" href={selected.sourceUrl} target="_blank" rel="noreferrer">عرض المصدر الرسمي</a>
              </div>
            </div>
          </article>
        ) : (
          <>
            <header className="hail-catalog-heading">
              <p className="hail-eyebrow">دليل محلي يعمل من دون إذن الموقع</p><h1>مسارات الهايكنق في حائل</h1>
              <p>{trails.length.toLocaleString('ar-SA')} مسارًا مراجعًا يمكنك تصفحها محليًا، ثم افتح الخريطة فقط عندما تحتاجها.</p>
              <div className="hail-catalog-actions"><a className="btn btn-light" href="#map">عرض الخريطة</a><button className="btn btn-light" type="button" onClick={() => openMapWith({ kind: 'near-me' })}>بالقرب مني</button></div>
              <label className="hail-trail-search"><span>ابحث في المسارات</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="مثال: عقدة أو توارن" /></label>
            </header>
            {loadError && <p className="hail-verification-note" role="alert">تعذّر تحميل الملف الكامل؛ تُعرض المسارات الأساسية مؤقتًا.</p>}
            <section className="hail-trail-grid" aria-label="قائمة مسارات حائل">
              {shownTrails.map((trail) => <article className="hail-trail-card" key={trail.slug}>
                <a href={`#trail/${trail.slug}`}><img src={trail.image} alt={trail.name} onError={(event) => { if (!event.currentTarget.src.endsWith(MISSING_PLACE_IMAGE)) event.currentTarget.src = MISSING_PLACE_IMAGE; }} /></a>
                <div className="hail-trail-card-body"><p className="hail-eyebrow">{trail.area}</p><h2><a href={`#trail/${trail.slug}`}>{trail.name}</a></h2><TrailFacts distanceKm={trail.distanceKm} difficulty={trail.difficulty} elevationGainM={trail.elevationGainM} /><a className="hail-card-link" href={`#trail/${trail.slug}`}>عرض التفاصيل</a></div>
              </article>)}
            </section>
            {visibleCount < visibleTrails.length && <div className="hail-load-more"><button className="btn btn-light" type="button" onClick={() => setVisibleCount((count) => count + TRAILS_PAGE_SIZE)}>تحميل المزيد</button></div>}
            {visibleTrails.length === 0 && <p className="hail-verification-note">لا توجد مسارات مطابقة لعبارة البحث.</p>}
            <p className="hail-verification-note">المسافات والأسماء موثقة من وكالة الأنباء السعودية. تُستكمل الصعوبة ونقاط البداية وملفات GPX بعد مطابقتها مع الملفات الأصلية.</p>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
