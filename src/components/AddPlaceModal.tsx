import { useState } from 'react';
import { errorText, submitPlaceSuggestion } from '../lib/api';
import { useAuthUser } from '../lib/auth';
import { locate, NEAR_ME_OPTIONS } from '../lib/geolocation';
import type { VenueType } from '../types';
import { Modal } from './Modal';

const TYPES: { value: VenueType; label: string }[] = [
  { value: 'hill', label: 'تل أو جبل' },
  { value: 'stairs', label: 'درج' },
  { value: 'hdb_block', label: 'مبنى مرتفع' },
  { value: 'park', label: 'منتزه' },
  { value: 'carpark', label: 'موقف سيارات' },
  { value: 'bridge', label: 'جسر' },
];

const num = (text: string, min: number, max: number) => {
  const value = Number(text.trim());
  return text.trim() !== '' && Number.isFinite(value) && value >= min && value <= max;
};

/**
 * اقتراح مكان غير موجود من رابط «إضافة مكان غير موجود» في تذييل الصفحة.
 * يصل الاقتراح إلى قائمة مراجعة المشرفين مثل رسالة التواصل. ويمكن ترك
 * الأرقام فارغة لأن إدخال ارتفاع خاطئ أسوأ من عدم إدخاله.
 */
export function AddPlaceModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const [type, setType] = useState<VenueType>('hill');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [gainM, setGainM] = useState('');
  const [summitM, setSummitM] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');
  const [locating, setLocating] = useState(false);
  const user = useAuthUser();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready =
    !busy &&
    name.trim().length >= 2 &&
    num(lat, -90, 90) &&
    num(lng, -180, 180) &&
    source.trim().length >= 3 &&
    (gainM.trim() === '' || num(gainM, 1, 9000)) &&
    (summitM.trim() === '' || num(summitM, 0, 9000));

  const useMyLocation = () => {
    setLocating(true);
    locate(
      NEAR_ME_OPTIONS,
      (here) => {
        setLat(here.lat.toFixed(5));
        setLng(here.lng.toFixed(5));
        setLocating(false);
      },
      () => setLocating(false),
    );
  };

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await submitPlaceSuggestion({ name, type, lat, lng, gainM, summitM, source, notes, author: user?.username ?? '' });
      setSent(true);
    } catch (err) {
      setError(`تعذّر إرسال الاقتراح: ${errorText(err)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="إضافة مكان غير موجود"
      onClose={onClose}
      footer={
        sent ? (
          <button type="button" className="btn btn-dark" onClick={onClose}>
            تم
          </button>
        ) : (
          <button type="button" className="btn btn-dark" disabled={!ready} onClick={() => void send()}>
            {busy ? 'جارٍ الإرسال…' : 'إرسال الاقتراح'}
          </button>
        )
      }
    >
      {sent ? (
        <p className="review-thanks">شكرًا لك — سيراجع أحد المشرفين التفاصيل ويضيف المكان إلى الخريطة.</p>
      ) : (
        <div className="report-form contact-form add-place-form">
          <p className="add-place-note">
            أضف الأماكن العامة فقط. إذا كان الدخول مقيّدًا أو يتطلب تصريحًا، فاذكر ذلك في الملاحظات. اترك الرقم فارغًا بدلًا من
            تخمينه؛ فعدم إدخال الارتفاع أفضل من إدخال قيمة خاطئة.
          </p>
          <label className="field">
            اسم المكان
            <input type="text" maxLength={80} placeholder="جبل السمراء" value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <div className="field">
            نوع المكان
            <div className="chip-row" role="radiogroup" aria-label="نوع المكان">
              {TYPES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={type === option.value}
                  className={`report-kind place-type${type === option.value ? ' on' : ''}`}
                  onClick={() => setType(option.value)}
                >
                  <strong>{option.label}</strong>
                </button>
              ))}
            </div>
          </div>
          <div className="add-place-coords">
            <label className="field">
              خط العرض
              <input type="text" inputMode="decimal" placeholder="27.5114" value={lat} onChange={(event) => setLat(event.target.value)} />
            </label>
            <label className="field">
              خط الطول
              <input type="text" inputMode="decimal" placeholder="41.7208" value={lng} onChange={(event) => setLng(event.target.value)} />
            </label>
          </div>
          <button type="button" className="add-place-locate" disabled={locating} onClick={useMyLocation}>
            {locating ? 'جارٍ تحديد الموقع…' : 'استخدام موقعي'}
          </button>
          <div className="add-place-coords">
            <label className="field">
              مقدار الصعود (م، اختياري)
              <input type="text" inputMode="decimal" placeholder="من نقطة البداية المعتادة" value={gainM} onChange={(event) => setGainM(event.target.value)} />
            </label>
            <label className="field">
              ارتفاع القمة (م، اختياري)
              <input type="text" inputMode="decimal" placeholder="الارتفاع عن سطح البحر" value={summitM} onChange={(event) => setSummitM(event.target.value)} />
            </label>
          </div>
          <label className="field">
            مصدر الأرقام
            <textarea
              className="review-comment"
              rows={2}
              maxLength={400}
              placeholder="رابط أو مرجع مساحي أو خريطة، أو طريقة القياس"
              value={source}
              onChange={(event) => setSource(event.target.value)}
            />
          </label>
          <label className="field">
            ملاحظات الوصول (اختياري)
            <textarea
              className="review-comment"
              rows={2}
              maxLength={400}
              placeholder="ساعات الزيارة والبوابات ومكان البداية"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </label>
          {error && <p className="review-error">{error}</p>}
        </div>
      )}
    </Modal>
  );
}
