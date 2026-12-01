import { HAIL_TRAILS, hailTrailFromHash } from '../data/hailTrails';
import { SiteFooter, SiteHeader } from './SiteChrome';
import { openMapWith } from '../lib/mapIntent';

function TrailFacts({ distanceKm, difficulty }: { distanceKm: number; difficulty: string }) {
  return <dl className="hail-trail-facts"><div><dt>المسافة</dt><dd>{distanceKm.toLocaleString('ar-SA')} كم</dd></div><div><dt>الصعوبة</dt><dd>{difficulty}</dd></div></dl>;
}

export function HailTrails() {
  const selected = hailTrailFromHash(window.location.hash);
  return (
    <div className="home hail-catalog">
      <SiteHeader sticky />
      <main className="home-shell hail-catalog-main">
        {selected ? (
          <article className="hail-trail-detail">
            <a className="hail-back" href="#trails">العودة إلى جميع المسارات</a>
            <img src={selected.image} alt={`مشهد توضيحي لـ ${selected.name}`} />
            <div className="hail-detail-body">
              <p className="hail-eyebrow">{selected.area}</p><h1>{selected.name}</h1>
              <TrailFacts distanceKm={selected.distanceKm} difficulty={selected.difficulty} />
              <dl className="hail-detail-list">
                <div><dt>نقطة البداية</dt><dd>{selected.startPoint}</dd></div>
                <div><dt>مقدار الصعود</dt><dd>{selected.elevationGainM == null ? 'قيد التحقق من ملف المسار' : `${selected.elevationGainM.toLocaleString('ar-SA')} م`}</dd></div>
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
              <p>ابدأ بهذه المسارات المعلنة رسميًا، ثم افتح الخريطة فقط عندما تحتاجها.</p>
              <div className="hail-catalog-actions"><a className="btn btn-light" href="#map">عرض الخريطة</a><button className="btn btn-light" type="button" onClick={() => openMapWith({ kind: 'near-me' })}>بالقرب مني</button></div>
            </header>
            <section className="hail-trail-grid" aria-label="قائمة مسارات حائل">
              {HAIL_TRAILS.map((trail) => <article className="hail-trail-card" key={trail.slug}>
                <a href={`#trail/${trail.slug}`}><img src={trail.image} alt={`مشهد توضيحي لـ ${trail.name}`} /></a>
                <div className="hail-trail-card-body"><p className="hail-eyebrow">{trail.area}</p><h2><a href={`#trail/${trail.slug}`}>{trail.name}</a></h2><TrailFacts distanceKm={trail.distanceKm} difficulty={trail.difficulty} /><a className="hail-card-link" href={`#trail/${trail.slug}`}>عرض التفاصيل</a></div>
              </article>)}
            </section>
            <p className="hail-verification-note">المسافات والأسماء موثقة من وكالة الأنباء السعودية. تُستكمل الصعوبة ونقاط البداية وملفات GPX بعد مطابقتها مع الملفات الأصلية.</p>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
