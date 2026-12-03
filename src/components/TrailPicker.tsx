import { useState, type FormEvent } from 'react';
import type { HailTrail } from '../data/hailTrails';

const PILOT_TRAILS = [
  {
    slug: 'd90ef96a-ea03-45d6-bbfa-0cbab4dbc084',
    name: 'وادي المدفع – توارن',
    distanceKm: 3.5, ascentM: 33, difficulty: 'سهل', terrain: 'وادٍ',
    source: 'عبدالله المحمدي على Wikiloc',
    url: 'https://www.wikiloc.com/hiking-trails/wdy-lmdf-fy-twrn-hyl-168685794',
  },
  {
    slug: 'e931d9f8-dcdf-4552-9a68-b7d1115fcc0e',
    name: 'موقدة حاتم الطائي',
    distanceKm: 5.3, ascentM: 245, difficulty: 'سهل', terrain: 'جبال',
    source: 'جمعية درب على Wikiloc',
    url: 'https://www.wikiloc.com/hiking-trails/msr-mwqd-htm-hatem-fire-llight-house-trail-158920063',
  },
  {
    slug: '3c74bda1-82c3-4ecd-812b-49e3c1002476',
    name: 'تلعة سيحان',
    distanceKm: 7.9, ascentM: 69, difficulty: 'سهل', terrain: 'وادٍ',
    source: 'Taylor Rhinehart على Wikiloc',
    url: 'https://www.wikiloc.com/hiking-trails/talat-sayhan-hail-saudi-arabia-244598938',
  },
  {
    slug: '95eaefe6-c792-4de3-b1ba-f17111a5a354',
    name: 'عقدة – لامة',
    distanceKm: 12.1, ascentM: 297, difficulty: 'متوسط', terrain: 'جبال',
    source: 'جمعية درب على Wikiloc',
    url: 'https://www.wikiloc.com/hiking-trails/msr-qdh-lmh-fy-hyl-egdah-lamah-trail-in-hail-195963933',
  },
];

export function TrailPicker({ trails }: { trails: readonly HailTrail[] }) {
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<typeof PILOT_TRAILS | null>(null);

  function findTrails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const maxKm = Number(values.get('maxKm'));
    const difficulty = values.get('difficulty');
    const terrain = values.get('terrain');

    setResults(
      PILOT_TRAILS.filter((trail) =>
        trail.distanceKm <= maxKm &&
        (difficulty === 'any' || trail.difficulty === difficulty) &&
        (terrain === 'any' || trail.terrain === terrain)
      ).sort((a, b) => a.ascentM - b.ascentM || a.distanceKm - b.distanceKm)
    );
  }

  return (
    <section className={`trail-picker${open ? ' open' : ''}`} aria-labelledby="trail-picker-title">
      <button className="btn btn-dark trail-picker-toggle" type="button" aria-expanded={open} onClick={() => setOpen((current) => !current)}>رشّح لي مسارًا</button>
      {open && <div className="trail-picker-panel">
      <h2 id="trail-picker-title">وش المسار اللي يناسبني؟</h2>
      <form onSubmit={findTrails}>
        <div className="hail-quick-filters">
          <label>
            أقصى مسافة
            <select name="maxKm" defaultValue="6">
              <option value="4">٤ كم</option>
              <option value="6">٦ كم</option>
              <option value="8">٨ كم</option>
              <option value="13">١٣ كم</option>
            </select>
          </label>
          <label>
            الصعوبة
            <select name="difficulty">
              <option value="any">أي مستوى</option>
              <option value="سهل">سهل</option>
              <option value="متوسط">متوسط</option>
            </select>
          </label>
          <label>
            التضاريس
            <select name="terrain">
              <option value="any">أي تضاريس</option>
              <option value="جبال">جبال</option>
              <option value="وادٍ">أودية</option>
            </select>
          </label>
        </div>
        <button className="btn btn-light" type="submit">اعرض النتائج</button>
      </form>

      <p role="status">
        {results?.length === 0 && 'ما لقينا مسارًا يطابق كل اختياراتك ضمن المسارات الأربعة. جرّبي تغيير أحد الخيارات.'}
        {results && results.length > 0 && `عدد المسارات المطابقة ${results.length.toLocaleString('ar-SA')}`}
      </p>

      {results?.length ? (
        <ol className="hail-trail-grid">
          {results.map((trail) => (
            <li className="hail-trail-card" key={trail.slug}>
              <div className="hail-trail-card-body">
                <h3>{trail.name}</h3>
                <p>يطابق اختياراتك · نحو {trail.distanceKm.toLocaleString('ar-SA')} كم · {trail.terrain}</p>
                <p>الصعود التراكمي {trail.ascentM.toLocaleString('ar-SA')} م · {trail.difficulty} حسب {trail.source}</p>
                <div className="hail-catalog-actions">
                  {trails.some((item) => item.slug === trail.slug) && (
                    <a className="btn btn-light" href={`#trail/${trail.slug}`}>
                      تفاصيل المسار
                    </a>
                  )}
                  <a className="btn btn-light" href={trail.url} target="_blank" rel="noreferrer">
                    عرض تسجيل المسار
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      </div>}
    </section>
  );
}
