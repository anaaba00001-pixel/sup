import { useState } from 'react';
import { errorText, submitPlaceSuggestion } from '../lib/api';
import { useAuthUser } from '../lib/auth';
import { locate, NEAR_ME_OPTIONS } from '../lib/geolocation';
import type { VenueType } from '../types';
import { Modal } from './Modal';
import { useTranslation } from 'react-i18next';

const TYPES: VenueType[] = ['hill', 'wadi', 'rock_formation', 'cave', 'desert', 'park', 'heritage', 'viewpoint', 'facility'];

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
  const { t } = useTranslation();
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
      setError(t('addPlace.error', { message: errorText(err) }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={t('addPlace.title')}
      onClose={onClose}
      footer={
        sent ? (
          <button type="button" className="btn btn-dark" onClick={onClose}>
            {t('app.done')}
          </button>
        ) : (
          <button type="button" className="btn btn-dark" disabled={!ready} onClick={() => void send()}>
            {busy ? t('common.sending') : t('addPlace.submit')}
          </button>
        )
      }
    >
      {sent ? (
        <p className="review-thanks">{t('addPlace.thanks')}</p>
      ) : (
        <div className="report-form contact-form add-place-form">
          <p className="add-place-note">{t('addPlace.intro')}</p>
          <label className="field">
            {t('addPlace.name')}
            <input type="text" maxLength={80} placeholder={t('addPlace.namePlaceholder')} value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <div className="field">
            {t('addPlace.type')}
            <div className="chip-row" role="radiogroup" aria-label={t('addPlace.type')}>
              {TYPES.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={type === option}
                  className={`report-kind place-type${type === option ? ' on' : ''}`}
                  onClick={() => setType(option)}
                >
                  <strong>{t(`venue.types.${option}`)}</strong>
                </button>
              ))}
            </div>
          </div>
          <div className="add-place-coords">
            <label className="field">
              {t('addPlace.latitude')}
              <input type="text" inputMode="decimal" placeholder="27.5114" value={lat} onChange={(event) => setLat(event.target.value)} />
            </label>
            <label className="field">
              {t('addPlace.longitude')}
              <input type="text" inputMode="decimal" placeholder="41.7208" value={lng} onChange={(event) => setLng(event.target.value)} />
            </label>
          </div>
          <button type="button" className="add-place-locate" disabled={locating} onClick={useMyLocation}>
            {locating ? t('addPlace.locating') : t('addPlace.useMyLocation')}
          </button>
          <div className="add-place-coords">
            <label className="field">
              {t('addPlace.gain')}
              <input type="text" inputMode="decimal" placeholder={t('addPlace.gainPlaceholder')} value={gainM} onChange={(event) => setGainM(event.target.value)} />
            </label>
            <label className="field">
              {t('addPlace.summit')}
              <input type="text" inputMode="decimal" placeholder={t('addPlace.summitPlaceholder')} value={summitM} onChange={(event) => setSummitM(event.target.value)} />
            </label>
          </div>
          <label className="field">
            {t('addPlace.source')}
            <textarea
              className="review-comment"
              rows={2}
              maxLength={400}
              placeholder={t('addPlace.sourcePlaceholder')}
              value={source}
              onChange={(event) => setSource(event.target.value)}
            />
          </label>
          <label className="field">
            {t('addPlace.notes')}
            <textarea
              className="review-comment"
              rows={2}
              maxLength={400}
              placeholder={t('addPlace.notesPlaceholder')}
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
