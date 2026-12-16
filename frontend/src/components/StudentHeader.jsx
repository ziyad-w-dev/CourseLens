import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { clearSession, getSession } from '../auth/session';
import { programName, trackOf } from '../lib/domain';
import { initials } from '../lib/format';
import { useIsMobile } from '../lib/useMediaQuery';
import { LogoMark } from './Logo';
import { LogoutIcon, TrackIcon } from './Icons';
import SettingsDialog from './SettingsDialog';
import styles from './Header.module.css';

export function useLogout() {
  const navigate = useNavigate();
  return () => {
    clearSession();
    navigate('/login');
  };
}

export function TrackPill({ track, short = false }) {
  const t = trackOf(track);
  return (
    <span
      className={short ? styles.trackPillSm : styles.trackPill}
      style={{ background: t.tint, color: t.color }}
    >
      <span className={styles.trackDot} style={{ background: t.color }}>
        <TrackIcon track={track} size={short ? 12 : 14} color="#FFFFFF" sw={short ? 2.4 : 2.2} />
      </span>
      {short ? t.short : t.name}
    </span>
  );
}

// Compact phone header: logo + short track pill (opens settings) + logout
function StudentMobileHeader({ trackId, logout, openSettings }) {
  const track = trackOf(trackId);
  return (
    <header className={styles.mHeader}>
      <Link to="/courses" className={styles.mBrand}>
        <LogoMark size={28} />
        <span className={styles.mBrandName}>CourseLens</span>
      </Link>
      <div className={styles.mRight}>
        <button
          type="button"
          onClick={openSettings}
          className={`${styles.settingsBtn} ${styles.mTrackBtn}`}
          aria-label={`${track.name} track — change track or program`}
        >
          <TrackPill track={track.id} short />
        </button>
        <button type="button" onClick={logout} className={styles.mLogout}>
          <LogoutIcon size={16} color="#172033" />
          Log out
        </button>
      </div>
    </header>
  );
}

// Header for all student pages (My courses, Course, Topic); compact on phones.
// The track pill / user block open the settings dialog; onProfileChange runs after a track or
// program change has been saved so the page can refetch its courses.
export default function StudentHeader({ current = false, onProfileChange }) {
  const [, setSession] = useState(getSession);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const session = getSession();
  const logout = useLogout();
  const isMobile = useIsMobile();
  const openSettings = () => setSettingsOpen(true);

  const settings = (
    <SettingsDialog
      open={settingsOpen}
      onClose={() => setSettingsOpen(false)}
      onSaved={(next) => {
        setSession(next);
        onProfileChange?.(next);
      }}
    />
  );

  if (isMobile) {
    return (
      <>
        <StudentMobileHeader trackId={session?.track} logout={logout} openSettings={openSettings} />
        {settings}
      </>
    );
  }
  return (
    <>
      <header className={styles.header}>
        <div className={styles.left}>
          <Link to="/courses" className={styles.brand}>
            <LogoMark size={30} />
            <span className={styles.brandName}>CourseLens</span>
          </Link>
          <nav className={styles.nav}>
            <Link to="/courses" aria-current={current ? 'page' : undefined} className={styles.navLink}>
              My courses
            </Link>
          </nav>
        </div>
        <div className={styles.right}>
          <button
            type="button"
            onClick={openSettings}
            className={styles.settingsBtn}
            aria-label={`${trackOf(session?.track).name} track — change track or program`}
          >
            <TrackPill track={session?.track} />
          </button>
          <button
            type="button"
            onClick={openSettings}
            className={`${styles.user} ${styles.settingsBtn}`}
            aria-label="Settings — change track or program"
          >
            <span className={styles.userText}>
              <span className={styles.userName}>{session?.fullName}</span>
              <span className={styles.userSub}>{programName(session?.program)}</span>
            </span>
            <span className={styles.avatar}>{initials(session?.fullName)}</span>
          </button>
          <span className={styles.divider} />
          <button type="button" onClick={logout} className={styles.logout}>
            <LogoutIcon size={16} color="#172033" />
            Log out
          </button>
        </div>
      </header>
      {settings}
    </>
  );
}
