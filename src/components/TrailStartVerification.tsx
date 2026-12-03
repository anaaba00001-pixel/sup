import { useState, type FormEvent } from 'react';
import type { HailTrail } from '../data/hailTrails';
import { verifiedTrailStarts } from '../data/verifiedTrailStarts';
import { submitReport } from '../lib/api';

type Answer = '' | 'confirmed' | 'different_start';

export function TrailStartVerification({ trail }: { trail: HailTrail }) {
  const [answer, setAnswer] = useState<Answer>('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const verified = verifiedTrailStarts[trail.slug];
  const latitude = verified?.latitude ?? trail.latitude;
  const longitude = verified?.longitude ?? trail.longitude;
  const displayedPoint = latitude != null && longitude != null ? `${latitude}, ${longitude}` : null;

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending' || status === 'sent' || !answer) return;

    const fields = new FormData(event.currentTarget);
    const visitDate = String(fields.get('visitDate') ?? '');
    const note = String(fields.get('note') ?? '').trim();
    const proposedLat = fields.get('latitude');
    const proposedLng = fields.get('longitude');
    const details = [
      'تحقق ميداني من نقطة البداية',
      `المسار: ${trail.name}`,
      `النتيجة: ${answer === 'confirmed' ? 'بدأت من النقطة المعروضة' : 'بدأت من نقطة ثانية'}`,
      `تاريخ الزيارة: ${visitDate}`,
    ];
    if (displayedPoint) details.push(`النقطة المعروضة: ${displayedPoint}`);
    if (answer === 'different_start') details.push(`النقطة المقترحة: ${proposedLat}, ${proposedLng}`);
    if (note) details.push(`ملاحظة: ${note}`);

    setStatus('sending');
    try {
      await submitReport({
        targetType: 'route',
        targetSlug: trail.slug,
        kind: 'wrong_details',
        message: details.join('\n'),
        author: '',
      });
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  }

  return (
    <details className="hail-recordings">
      <summary>تحقّق من نقطة البداية</summary>
      {status === 'sent' ? (
        <p role="status">وصلت مساهمتك وهي بانتظار المراجعة.</p>
      ) : (
        <form className="contact-form" onSubmit={send}>
          <p>سبق لك مشي هذا المسار؟ حدّد النقطة اللي بدأت منها.</p>
          <fieldset disabled={status === 'sending'}>
            <legend>من وين بدأت المشي؟</legend>
            {displayedPoint && (
              <div>
                <label>
                  <input type="radio" name="answer" required checked={answer === 'confirmed'} onChange={() => setAnswer('confirmed')} />
                  {' بدأت من النقطة المعروضة'}
                </label>
              </div>
            )}
            <div>
              <label>
                <input type="radio" name="answer" required checked={answer === 'different_start'} onChange={() => setAnswer('different_start')} />
                {' بدأت من نقطة ثانية'}
              </label>
            </div>
          </fieldset>
          {answer === 'different_start' && (
            <div className="add-place-coords">
              <label className="field">
                خط العرض للبداية البديلة
                <input type="number" name="latitude" dir="ltr" min="-90" max="90" step="any" required disabled={status === 'sending'} />
              </label>
              <label className="field">
                خط الطول للبداية البديلة
                <input type="number" name="longitude" dir="ltr" min="-180" max="180" step="any" required disabled={status === 'sending'} />
              </label>
            </div>
          )}
          <label className="field">
            تاريخ الزيارة
            <input type="date" name="visitDate" required disabled={status === 'sending'} />
          </label>
          <label className="field">
            ملاحظة عن المدخل (اختياري)
            <textarea name="note" className="review-comment" rows={2} maxLength={500} disabled={status === 'sending'} />
          </label>
          {status === 'error' && <p role="alert" className="review-error">تعذّر الإرسال. حاولي مرة ثانية.</p>}
          <button type="submit" className="btn btn-dark" disabled={status === 'sending'}>
            {status === 'sending' ? 'جارٍ الإرسال…' : 'إرسال للمراجعة'}
          </button>
        </form>
      )}
    </details>
  );
}
