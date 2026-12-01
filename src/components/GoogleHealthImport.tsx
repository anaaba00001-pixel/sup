import { useEffect, useState } from 'react';
import type { Route, Venue } from '../types';
import type { ElevationModel } from '../lib/elevation';
import { GpxParseError, toGpx } from '../lib/gpx';
import { parseTcx } from '../lib/tcx';
import { buildLoadedRoute, type LoadedRoute } from '../lib/loadRoute';
import { ApiError, errorText } from '../lib/api';
import {
  connectGoogleHealth,
  disconnectGoogleHealth,
  fetchWorkoutTcx,
  googleHealthStatus,
  listGoogleWorkouts,
  workoutActivity,
  type GoogleWorkout,
} from '../lib/googleHealth';
import { track } from '../lib/analytics';
import { ActivityIcon } from './ActivityIcon';
import { useUnits } from './UnitsContext';

interface GoogleHealthImportProps {
  elevationModel: ElevationModel | null;
  venues: Venue[];
  existingRoutes: Route[];
  onLoaded: (loaded: LoadedRoute) => void;
  onShowExisting: (slug: string) => void;
}

type Stage = 'checking' | 'disconnected' | 'loading' | 'ready' | 'error';

function workoutDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-SA', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * The "or pull it from Google" half of the import dialog. Linking is a
 * consent popup from the same OAuth client as sign-in — no redirect, no
 * server. Once linked, workouts list here and each import downloads its TCX
 * track, converts it to GPX and runs the same pipeline as a dropped file —
 * nothing is stored until the user publishes.
 */
export function GoogleHealthImport({ elevationModel, venues, existingRoutes, onLoaded, onShowExisting }: GoogleHealthImportProps) {
  const units = useUnits();
  const [stage, setStage] = useState<Stage>('checking');
  const [workouts, setWorkouts] = useState<GoogleWorkout[]>([]);
  const [alert, setAlert] = useState<{ message: string } | { duplicate: Route } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusLine, setStatusLine] = useState('');
  // Granular consent lets the user decline location; exports then always fail.
  const [hasLocation, setHasLocation] = useState(true);

  const loadWorkouts = async () => {
    setStage('loading');
    try {
      const listed = await listGoogleWorkouts();
      setWorkouts(listed.slice().sort((a, b) => b.startTime.localeCompare(a.startTime)));
      setStage('ready');
    } catch (caught) {
      setAlert({ message: errorText(caught) });
      setStage(caught instanceof Error && 'code' in caught && caught.code === 'access_denied' ? 'disconnected' : 'error');
    }
  };

  useEffect(() => {
    let live = true;
    googleHealthStatus()
      .then((status) => {
        if (!live) return;
        setHasLocation(status.hasLocation);
        if (status.connected) void loadWorkouts();
        else setStage('disconnected');
      })
      .catch(() => live && setStage('disconnected'));
    return () => {
      live = false;
    };
  }, []);

  const connect = async () => {
    setStage('checking');
    setAlert(null);
    try {
      await connectGoogleHealth(); // consent popup
      await loadWorkouts();
    } catch (caught) {
      setAlert({ message: errorText(caught) });
      setStage('disconnected');
    }
  };

  const importWorkout = async (workout: GoogleWorkout) => {
    if (!hasLocation) {
      setAlert({ message: 'لم يحصل Google على إذن الموقع، لذلك لا يمكن تصدير مسارات GPS. افصل الربط ثم أعده مع السماح بالإذن.' });
      return;
    }
    setBusyId(workout.id);
    setAlert(null);
    setStatusLine('جارٍ تنزيل مسار GPS…');
    try {
      const tcx = await fetchWorkoutTcx(workout.id);
      const parsed = parseTcx(tcx);
      // The stored original is the converted GPX — timestamps included so
      // speed classification and the recorded date keep working.
      const gpx = toGpx(workout.name, parsed.points, [], true, parsed.times);
      setStatusLine('');
      const result = await buildLoadedRoute(parsed, gpx, workout.name, {
        elevationModel,
        venues,
        existingRoutes,
        onStatus: setStatusLine,
      });
      if (result.kind === 'duplicate') {
        setAlert({ duplicate: result.route });
        return;
      }
      track('ghealth_import', workout.name);
      onLoaded(result.loaded);
    } catch (caught) {
      // Show the real cause — a bare "something went wrong" is undiagnosable.
      setAlert({
        message:
          caught instanceof GpxParseError || caught instanceof ApiError
            ? caught.message
            : `تعذّر استيراد النشاط: ${caught instanceof Error ? caught.message : 'حدث خطأ غير متوقع.'}`,
      });
    } finally {
      setBusyId(null);
      setStatusLine('');
    }
  };

  return (
    <div className="ghealth">
      <div className="ghealth-divider" aria-hidden="true">
        <span>أو استورده من Google Health</span>
      </div>

      {stage === 'checking' || stage === 'loading' ? (
        <p className="ghealth-row muted">{stage === 'checking' ? 'جارٍ التحقق من الاتصال…' : 'جارٍ جلب أنشطتك…'}</p>
      ) : stage === 'disconnected' ? (
        <div className="ghealth-row">
          <p>
            اربط Google Health لاستيراد أنشطة GPS من Fitbit وPixel Watch والساعات المتزامنة.
            <span className="ghealth-disclosure">
              يقرأ «مسارات حائل» قائمة أنشطتك ومسارات GPS لتحويلها إلى مسارات، ولا يُحفظ شيء حتى تختار النشر.
            </span>
          </p>
          <button type="button" className="btn btn-light btn-sm" onClick={() => void connect()}>
            ربط Google Health
          </button>
        </div>
      ) : stage === 'error' ? (
        <div className="ghealth-row">
          <p className="ghealth-note error">{alert && 'message' in alert ? alert.message : 'لم يستجب Google Health.'}</p>
          <button type="button" className="btn btn-light btn-sm" onClick={() => void loadWorkouts()}>
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <>
          {!hasLocation && (
            <p className="ghealth-note error">
              رُفض إذن الموقع، لذلك لا يمكن تصدير مسارات GPS. افصل الربط ثم أعده مع السماح بالإذن.
            </p>
          )}
          {workouts.length === 0 ? (
            <p className="ghealth-row muted">لم نعثر على أنشطة؛ ستظهر هنا أنشطة الجري وركوب الدراجات والهايكنق المسجلة عبر GPS.</p>
          ) : (
            <ul className="ghealth-list">
              {workouts.map((workout) => (
                <li key={workout.id} className="ghealth-workout">
                  <ActivityIcon activity={workoutActivity(workout.type)} size={15} />
                  <span className="ghealth-workout-main">
                    <strong>{workout.name}</strong>
                    <span className="muted">
                      {workoutDate(workout.startTime)}
                      {workout.distanceM ? ` · ${units.distance(workout.distanceM)}` : ''}
                      {workout.hasGps ? '' : ' · لا يتوفر مسار GPS'}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    disabled={!workout.hasGps || busyId !== null}
                    onClick={() => void importWorkout(workout)}
                  >
                    {busyId === workout.id ? 'جارٍ الاستيراد…' : 'استيراد'}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {statusLine && <p className="ghealth-row muted" role="status">{statusLine}</p>}
          {alert && 'duplicate' in alert && (
            <div className="gpx-import-duplicate" role="alert">
              <p>
                <strong>هذا المسار موجود بالفعل</strong> باسم «{alert.duplicate.name}». يُحفظ كل مسار مرة واحدة للمحافظة على وضوح الخريطة.
              </p>
              <button type="button" className="btn btn-light" onClick={() => onShowExisting(alert.duplicate.slug)}>
                عرضه على الخريطة
              </button>
            </div>
          )}
          <button
            type="button"
            className="ghealth-unlink"
            onClick={() => {
              void disconnectGoogleHealth()
                .then(() => {
                  setWorkouts([]);
                  setStage('disconnected');
                })
                .catch((caught) => setAlert({ message: errorText(caught) }));
            }}
          >
            إلغاء ربط Google Health
          </button>
        </>
      )}

      {alert && 'message' in alert && stage !== 'error' && (
        <p className="gpx-import-error" role="alert">{alert.message}</p>
      )}
    </div>
  );
}
