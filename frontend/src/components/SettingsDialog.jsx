import { useEffect, useRef, useState } from 'react';
import { updateMyProgram, updateMyTrack } from '../api/endpoints';
import { getSession, updateSession } from '../auth/session';
import { PROGRAMS, TRACKS, TRACK_ORDER } from '../lib/domain';
import { AlertIcon, CheckIcon, ChevronDown, TrackIcon } from './Icons';
import styles from './SettingsDialog.module.css';

// Student settings: change career track (PATCH /users/me/track) and program (PATCH /users/me/program).
// onSaved(session) runs after at least one change succeeded, so the page can refetch its courses.
export default function SettingsDialog({ open, onClose, onSaved }) {
  const ref = useRef(null);
  const [track, setTrack] = useState('');
  const [program, setProgram] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const s = getSession();
      setTrack(s?.track || TRACK_ORDER[0]);
      setProgram(s?.program || PROGRAMS[0].id);
      setError(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const session = getSession();
  const dirty = track !== session?.track || program !== session?.program;

  async function save(e) {
    e.preventDefault();
    if (!dirty) {
      onClose();
      return;
    }
    setSaving(true);
    setError(null);
    let changed = false;
    try {
      if (track !== getSession()?.track) {
        const profile = await updateMyTrack(track);
        updateSession({ track: profile.track });
        changed = true;
      }
      if (program !== getSession()?.program) {
        const profile = await updateMyProgram(program);
        updateSession({ program: profile.program });
        changed = true;
      }
      onSaved?.(getSession());
      onClose();
    } catch (err) {
      // a track change may have gone through before the program change failed
      if (changed) onSaved?.(getSession());
      if (err.status !== 401) setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="settings-title"
      onClose={onClose}
      onCancel={(e) => saving && e.preventDefault()}
    >
      <form onSubmit={save} className={styles.form}>
        <div className={styles.head}>
          <h2 id="settings-title" className={styles.title}>Settings</h2>
          <p className={styles.sub}>Your courses are re-ranked for whatever you pick here.</p>
        </div>

        <fieldset className={styles.fieldset} disabled={saving}>
          <legend className={styles.label}>Career track</legend>
          <div className={styles.tracks}>
            {TRACK_ORDER.map((id) => {
              const t = TRACKS[id];
              const sel = track === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={sel}
                  onClick={() => setTrack(id)}
                  className={styles.trackCard}
                  style={sel ? { borderColor: t.color, background: t.tint } : undefined}
                >
                  <span className={styles.trackIcon} style={{ background: sel ? t.color : t.tint }}>
                    <TrackIcon track={id} size={18} color={sel ? '#FFFFFF' : t.color} />
                  </span>
                  <span className={styles.trackText}>
                    <span className={styles.trackName} style={{ color: sel ? t.color : 'var(--ink)' }}>{t.name}</span>
                    <span className={styles.trackDesc}>{t.desc}</span>
                  </span>
                  {sel && (
                    <span className={styles.trackCheck} style={{ background: t.color }}>
                      <CheckIcon size={12} color="#FFFFFF" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className={styles.field}>
          <label htmlFor="settings-program" className={styles.label}>Program</label>
          <div className={styles.selectWrap}>
            <select
              id="settings-program"
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              disabled={saving}
              className={styles.select}
            >
              {PROGRAMS.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <span className={styles.selectIcon}><ChevronDown size={18} color="#586174" /></span>
          </div>
        </div>

        {error && (
          <p className={styles.error} role="alert">
            <AlertIcon size={15} color="currentColor" />
            {error}
          </p>
        )}

        <div className={styles.actions}>
          <button type="button" className={styles.btnLight} onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className={styles.btnDark} disabled={saving || !dirty}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
