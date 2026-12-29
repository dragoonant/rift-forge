import { createRoot } from 'react-dom/client';
import { AUDIO_MANIFEST, type MusicTrackId, type SfxKind } from './audio.ts';

function SoundsPage() {
  const sfxEntries = Object.entries(AUDIO_MANIFEST.sfx) as Array<[SfxKind, string[]]>;
  const musicEntries = Object.entries(AUDIO_MANIFEST.music) as Array<[MusicTrackId, string]>;

  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", background: '#09111f', color: '#e6edf7', minHeight: '100vh', padding: '32px' }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <h1 style={{ fontFamily: "'Philosopher', serif", fontSize: 34, color: '#e8c474', margin: 0 }}>
          Rift Forge — Audio Audition
        </h1>
        <p style={{ color: '#9ab0cc', marginTop: 8 }}>
          Status: <strong>Not verified by ear</strong> (KB Rule 9). All SFX levelled to -18 LUFS mono; music tracks levelled to -16 LUFS stereo.
        </p>

        <h2 style={{ color: '#38bdf8', marginTop: 28, borderBottom: '1px solid #1e3454', paddingBottom: 8 }}>
          Music Tracks ({musicEntries.filter(([, u]) => Boolean(u)).length}/{musicEntries.length})
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {musicEntries.map(([id, url]) => (
            <div key={id} style={{ background: '#101d33', border: '1px solid #223b5e', borderRadius: 10, padding: 14 }}>
              <div style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>{id}</div>
              {url ? <audio controls src={url} style={{ width: '100%' }} /> : <span style={{ color: '#7890ad' }}>Pending generation</span>}
            </div>
          ))}
        </div>

        <h2 style={{ color: '#38bdf8', marginTop: 32, borderBottom: '1px solid #1e3454', paddingBottom: 8 }}>
          Sound Effects ({sfxEntries.reduce((s, [, a]) => s + a.length, 0)} takes)
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {sfxEntries.map(([id, urls]) => (
            <div key={id} style={{ background: '#101d33', border: '1px solid #223b5e', borderRadius: 10, padding: 14 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>{id} ({urls.length} takes)</div>
              {urls.length === 0 ? (
                <span style={{ color: '#7890ad' }}>Pending generation</span>
              ) : (
                urls.map((u, idx) => (
                  <div key={u} style={{ marginBottom: 6 }}>
                    <div style={{ fontSize: 12, color: '#9ab0cc' }}>Take {idx + 1}</div>
                    <audio controls src={u} style={{ width: '100%', height: 32 }} />
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<SoundsPage />);
