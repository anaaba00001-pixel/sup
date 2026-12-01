import { useState } from 'react';
import { errorText, submitContact, type ContactKind } from '../lib/api';
import { useAuthUser } from '../lib/auth';
import { Modal } from './Modal';

const KINDS: { value: ContactKind; label: string; hint: string }[] = [
  { value: 'question', label: 'سؤال', hint: 'أي شيء ترغب في السؤال عنه' },
  { value: 'feedback', label: 'ملاحظات', hint: 'ما الذي أعجبك أو كان غير واضح' },
  { value: 'removal', label: 'طلب إزالة', hint: 'اذكر الصفحة أو المسار المطلوب إزالته' },
  { value: 'other', label: 'موضوع آخر', hint: '' },
];

/**
 * The one form behind the Contact page and the account menu's Help and
 * feedback. Messages land in the moderators' report queue, so nothing here
 * is public; an email is only asked for when a reply is wanted.
 */
export function ContactForm({ onSent }: { onSent?: () => void }) {
  const [kind, setKind] = useState<ContactKind>('question');
  const [message, setMessage] = useState('');
  const [replyTo, setReplyTo] = useState('');
  const user = useAuthUser();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailOk = replyTo.trim() === '' || /^\S+@\S+\.\S+$/.test(replyTo.trim());
  const ready = !busy && message.trim().length >= 3 && emailOk;

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await submitContact({ kind, message, author: user?.username ?? '', replyTo });
      setSent(true);
    } catch (err) {
      setError(`تعذّر الإرسال: ${errorText(err)}`);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="contact-form">
        <p className="review-thanks">
          شكرًا لك، وصلت رسالتك إلى قائمة المشرفين.{replyTo.trim() ? ' سنرد عليك عبر البريد الذي أدخلته.' : ''}
        </p>
        {onSent && (
          <button type="button" className="btn btn-dark contact-send" onClick={onSent}>
            تم
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="report-form contact-form">
      <div className="report-kinds" role="radiogroup" aria-label="موضوع الرسالة">
        {KINDS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={kind === option.value}
            className={`report-kind${kind === option.value ? ' on' : ''}`}
            onClick={() => setKind(option.value)}
          >
            <strong>{option.label}</strong>
            {option.hint && <span>{option.hint}</span>}
          </button>
        ))}
      </div>
      <textarea
        className="review-comment"
        rows={4}
        maxLength={1000}
        placeholder="يساعدنا إرفاق رابط الصفحة أو المسار أو الصورة المقصودة."
        value={message}
        onChange={(event) => setMessage(event.target.value)}
      />
      <label className="field">
        البريد الإلكتروني للرد (اختياري)
        <input
          type="email"
          maxLength={160}
          placeholder="أدخله فقط إذا كنت ترغب في تلقي رد"
          value={replyTo}
          onChange={(event) => setReplyTo(event.target.value)}
        />
      </label>
      {error && <p className="review-error">{error}</p>}
      <button type="button" className="btn btn-dark contact-send" disabled={!ready} onClick={() => void send()}>
        {busy ? 'جارٍ الإرسال…' : 'إرسال'}
      </button>
    </div>
  );
}

/** The same form as a dialog, so the account menu can open it over any page. */
export function ContactModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="المساعدة والملاحظات" onClose={onClose}>
      <ContactForm onSent={onClose} />
    </Modal>
  );
}
