import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase, createSession, joinSession, addMember, getMembers, castVote, getVotesForItem, saveMatch, getMatchHistory } from './lib/supabase.js';
import { fetchRestaurants, fetchMovies, fetchActivities, getUserLocation } from './lib/api.js';

// ═══════════════════════════════════════════════════════════════════════════════
// DESIGN TOKENS
// ═══════════════════════════════════════════════════════════════════════════════
const T = {
  bg: '#0d0d1a',
  surface: 'rgba(255,255,255,0.06)',
  surfaceHover: 'rgba(255,255,255,0.10)',
  border: 'rgba(255,255,255,0.10)',
  text: '#f0f0ff',
  muted: 'rgba(240,240,255,0.45)',
  accent: '#FFE566',
  accentAlt: '#FF6B6B',
  yes: '#00D084',
  no: '#FF4757',
  radius: { sm: 12, md: 18, lg: 24, xl: 32 },
  font: { display: "'Syne', sans-serif", body: "'DM Sans', sans-serif" },
};

// ═══════════════════════════════════════════════════════════════════════════════
// CONFETTI
// ═══════════════════════════════════════════════════════════════════════════════
function Confetti({ active }) {
  const pieces = useRef(
    Array.from({ length: 70 }, (_, i) => ({
      id: i,
      color: ['#FF6B6B','#4ECDC4','#FFE566','#A8E6CF','#FF8B94','#C3B1E1','#96FBC4'][i % 7],
      left: Math.random() * 100,
      delay: Math.random() * 1,
      dur: 1.8 + Math.random() * 1.2,
      size: 5 + Math.random() * 9,
      shape: Math.random() > 0.5 ? '50%' : '2px',
    }))
  ).current;
  if (!active) return null;
  return (
    <div style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:9999, overflow:'hidden' }}>
      <style>{`@keyframes cf{0%{transform:translateY(0) rotate(0deg);opacity:1}100%{transform:translateY(110vh) rotate(720deg);opacity:0}}`}</style>
      {pieces.map(p => (
        <div key={p.id} style={{
          position:'absolute', left:`${p.left}%`, top:-20,
          width:p.size, height:p.size, background:p.color,
          borderRadius:p.shape,
          animation:`cf ${p.dur}s ease-in ${p.delay}s forwards`,
        }}/>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SWIPE CARD
// ═══════════════════════════════════════════════════════════════════════════════
function SwipeCard({ item, onSwipe, isTop, stackIndex }) {
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const start = useRef(null);

  const onStart = (cx, cy) => { start.current = { x: cx, y: cy }; setDrag(d => ({ ...d, active: true })); };
  const onMove  = (cx, cy) => {
    if (!start.current) return;
    setDrag({ x: cx - start.current.x, y: (cy - start.current.y) * 0.25, active: true });
  };
  const onEnd = () => {
    if (!drag.active) return;
    if (drag.x > 90)  onSwipe('right', item);
    else if (drag.x < -90) onSwipe('left', item);
    setDrag({ x: 0, y: 0, active: false });
    start.current = null;
  };

  const rot = drag.x * 0.07;
  const yesOp = Math.min(1, Math.max(0, drag.x / 80));
  const noOp  = Math.min(1, Math.max(0, -drag.x / 80));
  const scale = isTop ? 1 : 1 - stackIndex * 0.04;
  const ty    = isTop ? 0 : stackIndex * 12;

  return (
    <div
      onMouseDown={e => onStart(e.clientX, e.clientY)}
      onMouseMove={e => drag.active && onMove(e.clientX, e.clientY)}
      onMouseUp={onEnd} onMouseLeave={onEnd}
      onTouchStart={e => onStart(e.touches[0].clientX, e.touches[0].clientY)}
      onTouchMove={e => onMove(e.touches[0].clientX, e.touches[0].clientY)}
      onTouchEnd={onEnd}
      style={{
        position:'absolute', width:'100%', bottom:0,
        transform:`translateX(${drag.x}px) translateY(${drag.y + ty}px) rotate(${rot}deg) scale(${scale})`,
        transition: drag.active ? 'none' : 'transform 0.35s cubic-bezier(0.34,1.56,0.64,1)',
        zIndex: 10 - stackIndex,
        cursor: drag.active ? 'grabbing' : 'grab',
        userSelect:'none',
        touchAction:'none',
      }}
    >
      <div style={{
        borderRadius: T.radius.xl,
        overflow:'hidden',
        boxShadow:'0 24px 80px rgba(0,0,0,0.5), 0 4px 16px rgba(0,0,0,0.3)',
        background:'linear-gradient(160deg, #1e1e35, #16162a)',
        border:`1px solid ${T.border}`,
      }}>
        {/* ── Card Image / Hero ── */}
        <div style={{
          height: 240, position:'relative', overflow:'hidden',
          background:`linear-gradient(135deg, ${item.color}cc, ${item.color}55)`,
        }}>
          {item.poster || item.photo ? (
            <img
              src={item.poster || item.photo}
              alt={item.name}
              style={{ width:'100%', height:'100%', objectFit:'cover', opacity:0.85 }}
              onError={e => { e.target.style.display='none'; }}
            />
          ) : (
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100%' }}>
              <span style={{ fontSize:90, filter:'drop-shadow(0 8px 16px rgba(0,0,0,0.4))' }}>{item.emoji}</span>
            </div>
          )}
          {/* gradient overlay */}
          <div style={{ position:'absolute', inset:0, background:'linear-gradient(to bottom, transparent 40%, rgba(22,22,42,0.95) 100%)' }}/>

          {/* YES / NO stamps */}
          <div style={{
            position:'absolute', top:16, left:16,
            background:T.yes, color:'#fff', borderRadius:10,
            padding:'6px 14px', fontWeight:900, fontSize:18, letterSpacing:'0.08em',
            opacity:yesOp, transform:'rotate(-10deg)',
            boxShadow:`0 4px 20px ${T.yes}55`,
            border:`3px solid ${T.yes}`,
          }}>✓ YES</div>
          <div style={{
            position:'absolute', top:16, right:16,
            background:T.no, color:'#fff', borderRadius:10,
            padding:'6px 14px', fontWeight:900, fontSize:18, letterSpacing:'0.08em',
            opacity:noOp, transform:'rotate(10deg)',
            boxShadow:`0 4px 20px ${T.no}55`,
            border:`3px solid ${T.no}`,
          }}>✕ NOPE</div>

          {/* open badge */}
          {item.isOpen !== undefined && (
            <div style={{
              position:'absolute', bottom:16, left:16,
              background: item.isOpen ? `${T.yes}22` : `${T.no}22`,
              color: item.isOpen ? T.yes : T.no,
              border:`1px solid ${item.isOpen ? T.yes : T.no}55`,
              borderRadius:8, padding:'3px 10px', fontSize:11, fontWeight:800, letterSpacing:'0.06em',
            }}>{item.isOpen ? '● OPEN NOW' : '● CLOSED'}</div>
          )}
        </div>

        {/* ── Card Body ── */}
        <div style={{ padding:'18px 20px 20px' }}>
          <div style={{ marginBottom:10 }}>
            <h2 style={{ fontFamily:T.font.display, fontSize:22, fontWeight:900, color:T.text, margin:'0 0 3px', lineHeight:1.2 }}>
              {item.name}
            </h2>
            <p style={{ fontSize:13, color:T.muted, fontWeight:600, letterSpacing:'0.04em', textTransform:'uppercase' }}>
              {item.cuisine || item.genre || item.type}
              {item.releaseYear && ` · ${item.releaseYear}`}
            </p>
          </div>

          {item.description && (
            <p style={{ fontSize:13, color:T.muted, lineHeight:1.5, marginBottom:12, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>
              {item.description}
            </p>
          )}

          <div style={{ display:'flex', gap:12, marginBottom:12 }}>
            <Chip icon="⭐" val={item.rating} />
            <Chip icon="💰" val={item.price || item.duration || 'Free'} />
            {item.distance && <Chip icon="📍" val={item.distance} />}
          </div>

          <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
            {(item.tags || []).slice(0, 4).map(tag => (
              <span key={tag} style={{
                background:`${item.color}20`, color:item.color,
                borderRadius:20, padding:'3px 10px', fontSize:11, fontWeight:700,
                border:`1px solid ${item.color}33`,
              }}>{tag}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const Chip = ({ icon, val }) => (
  <div style={{
    background:T.surface, borderRadius:10, padding:'5px 10px',
    display:'flex', alignItems:'center', gap:5,
    border:`1px solid ${T.border}`,
  }}>
    <span style={{ fontSize:12 }}>{icon}</span>
    <span style={{ fontSize:13, fontWeight:700, color:T.text }}>{val}</span>
  </div>
);

// ═══════════════════════════════════════════════════════════════════════════════
// MATCH CELEBRATION SCREEN
// ═══════════════════════════════════════════════════════════════════════════════
function MatchScreen({ match, session, members, onContinue }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { setTimeout(() => setVisible(true), 50); }, []);

  return (
    <div style={{
      position:'fixed', inset:0, zIndex:1000, overflowY:'auto',
      background:'linear-gradient(135deg, #0d0d1a 0%, #1a1a2e 50%, #0f3460 100%)',
      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
      padding:24,
    }}>
      <Confetti active={visible} />
      <div style={{
        width:'100%', maxWidth:420, textAlign:'center',
        transform: visible ? 'scale(1) translateY(0)' : 'scale(0.7) translateY(40px)',
        opacity: visible ? 1 : 0,
        transition:'all 0.6s cubic-bezier(0.34,1.56,0.64,1)',
      }}>
        {/* Emoji */}
        <div style={{ fontSize:88, marginBottom:8, display:'inline-block', animation:'pulse 1.2s ease-in-out infinite alternate' }}>
          {match.emoji}
        </div>

        <div style={{ fontSize:12, fontWeight:900, letterSpacing:'0.25em', color:T.accent, textTransform:'uppercase', marginBottom:6 }}>
          🎉 It's a Match!
        </div>
        <h1 style={{ fontFamily:T.font.display, fontSize:34, fontWeight:900, color:T.text, margin:'0 0 6px', lineHeight:1.1 }}>
          {match.name}
        </h1>
        <p style={{ color:T.muted, fontSize:14, marginBottom:28 }}>
          {members.join(' & ')} all agreed!
        </p>

        {/* Details card */}
        <div style={{
          background:'rgba(255,255,255,0.06)', borderRadius:T.radius.lg,
          border:`1px solid ${T.border}`, padding:'20px 24px', marginBottom:20,
          backdropFilter:'blur(12px)',
        }}>
          <div style={{ display:'flex', gap:20, justifyContent:'center', marginBottom:14 }}>
            <Stat2 label="Rating" val={`⭐ ${match.rating}`} />
            <Stat2 label="Price" val={match.price || match.duration || '—'} />
            {match.distance && <Stat2 label="Distance" val={match.distance} />}
          </div>
          <div style={{ display:'flex', gap:6, flexWrap:'wrap', justifyContent:'center' }}>
            {(match.tags||[]).map(t => (
              <span key={t} style={{ background:`${match.color}30`, color:match.color, borderRadius:20, padding:'3px 10px', fontSize:11, fontWeight:700 }}>{t}</span>
            ))}
          </div>
          {match.address && (
            <p style={{ color:T.muted, fontSize:12, marginTop:12 }}>📍 {match.address}</p>
          )}
        </div>

        <div style={{ display:'flex', gap:10 }}>
          <button onClick={onContinue} style={{
            flex:1, padding:'15px', borderRadius:T.radius.md, border:`1px solid ${T.border}`,
            background:T.surface, color:T.text, fontSize:14, fontWeight:700, cursor:'pointer',
          }}>Keep Browsing</button>
          {match.mapsUrl && match.mapsUrl !== '#' ? (
            <a href={match.mapsUrl} target="_blank" rel="noopener noreferrer" style={{
              flex:2, padding:'15px', borderRadius:T.radius.md, border:'none',
              background:`linear-gradient(135deg, ${match.color}, ${match.color}99)`,
              color:'#fff', fontSize:14, fontWeight:900, cursor:'pointer',
              textDecoration:'none', display:'flex', alignItems:'center', justifyContent:'center',
              boxShadow:`0 8px 28px ${match.color}44`,
            }}>🗺 Get Directions</a>
          ) : (
            <button onClick={onContinue} style={{
              flex:2, padding:'15px', borderRadius:T.radius.md, border:'none',
              background:`linear-gradient(135deg, ${match.color}, ${match.color}99)`,
              color:'#fff', fontSize:14, fontWeight:900, cursor:'pointer',
              boxShadow:`0 8px 28px ${match.color}44`,
            }}>🎬 Let's Watch!</button>
          )}
        </div>
      </div>
      <style>{`@keyframes pulse{from{transform:scale(1)}to{transform:scale(1.12)}}`}</style>
    </div>
  );
}

const Stat2 = ({ label, val }) => (
  <div style={{ textAlign:'center' }}>
    <div style={{ fontWeight:800, color:T.text, fontSize:16 }}>{val}</div>
    <div style={{ fontSize:10, color:T.muted, fontWeight:700, letterSpacing:'0.06em', textTransform:'uppercase' }}>{label}</div>
  </div>
);

// ═══════════════════════════════════════════════════════════════════════════════
// SETUP / ONBOARDING
// ═══════════════════════════════════════════════════════════════════════════════
function SetupScreen({ onStart }) {
  const [step, setStep] = useState(0);          // 0=home 1=name 2=category 3=share/join
  const [flow, setFlow] = useState(null);       // 'create' | 'join'
  const [mode, setMode] = useState('couple');   // 'couple' | 'group'
  const [name, setName] = useState('');
  const [category, setCategory] = useState('restaurants');
  const [threshold, setThreshold] = useState(100);
  const [joinCode, setJoinCode] = useState('');
  const [createdSession, setCreatedSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    setLoading(true); setError('');
    try {
      let lat, lng;
      if (category === 'restaurants') {
        try { ({ lat, lng } = await getUserLocation()); } catch {}
      }
      const sess = await createSession({ hostName: name, category, threshold, lat, lng });
      await addMember(sess.id, name);
      setCreatedSession(sess);
      setStep(3);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  const handleJoin = async () => {
    setLoading(true); setError('');
    try {
      const sess = await joinSession(joinCode);
      await addMember(sess.id, name);
      const members = await getMembers(sess.id);
      onStart({ session: sess, userName: name, members: members.map(m => m.user_name) });
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  const handleStartSession = async () => {
    setLoading(true);
    try {
      const members = await getMembers(createdSession.id);
      onStart({ session: createdSession, userName: name, members: members.map(m => m.user_name) });
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  const copyCode = () => {
    navigator.clipboard?.writeText(createdSession.code);
  };

  // ── Step 0: Home ────────────────────────────────────────────────────────────
  if (step === 0) return (
    <div style={S.page}>
      <div style={{ textAlign:'center', marginBottom:48 }}>
        <div style={{ fontSize:64, marginBottom:12 }}>💫</div>
        <h1 style={{ fontFamily:T.font.display, fontSize:48, fontWeight:900, margin:'0 0 8px', background:`linear-gradient(135deg, ${T.text} 0%, ${T.accent} 100%)`, WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
          SwipeMatch
        </h1>
        <p style={{ color:T.muted, fontSize:16, margin:0 }}>Stop debating. Start deciding.</p>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:12, width:'100%' }}>
        {[
          { icon:'✨', label:'Create a Session', sub:'Host a new decision room', action:() => { setFlow('create'); setStep(1); } },
          { icon:'🔗', label:'Join a Session', sub:'Enter a code from a friend', action:() => { setFlow('join'); setStep(1); } },
        ].map(opt => (
          <button key={opt.label} onClick={opt.action} style={S.bigBtn}>
            <span style={{ fontSize:28 }}>{opt.icon}</span>
            <div style={{ textAlign:'left' }}>
              <div style={{ fontWeight:800, fontSize:16, color:T.text }}>{opt.label}</div>
              <div style={{ fontSize:13, color:T.muted }}>{opt.sub}</div>
            </div>
            <span style={{ marginLeft:'auto', color:T.muted, fontSize:22 }}>›</span>
          </button>
        ))}
      </div>
    </div>
  );

  // ── Step 1: Name ────────────────────────────────────────────────────────────
  if (step === 1) return (
    <div style={S.page}>
      <BackBtn onClick={() => setStep(0)} />
      <StepHeader icon="👤" title="Your name" sub="How will your group see you?" />
      <input
        value={name} onChange={e => setName(e.target.value)}
        placeholder="e.g. Alex, Sarah, Team 🍕..."
        style={S.input}
        onKeyDown={e => e.key === 'Enter' && name.trim() && setStep(2)}
        autoFocus
      />
      {error && <p style={S.error}>{error}</p>}
      <button disabled={!name.trim()} onClick={() => setStep(2)} style={{ ...S.cta, opacity: name.trim() ? 1 : 0.4 }}>
        Continue →
      </button>
      {flow === 'join' && (
        <>
          <div style={{ color:T.muted, fontSize:13, margin:'16px 0', textAlign:'center' }}>— or paste your invite code —</div>
          <input
            value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())}
            placeholder="e.g. AB12CD"
            style={{ ...S.input, fontFamily:'monospace', fontSize:22, fontWeight:900, letterSpacing:'0.25em', textAlign:'center', marginBottom:12 }}
          />
          <button
            disabled={!name.trim() || joinCode.length < 6 || loading}
            onClick={handleJoin}
            style={{ ...S.cta, background:'linear-gradient(135deg, #4ECDC4, #44A08D)', opacity: (!name.trim() || joinCode.length < 6 || loading) ? 0.4 : 1 }}
          >{loading ? 'Joining...' : '🔗 Join Session'}</button>
        </>
      )}
    </div>
  );

  // ── Step 2: Category + options ───────────────────────────────────────────────
  if (step === 2 && flow === 'create') return (
    <div style={{ ...S.page, justifyContent:'flex-start', paddingTop:40, overflowY:'auto' }}>
      <BackBtn onClick={() => setStep(1)} />
      <StepHeader icon="🎯" title="What to decide?" sub="Pick a category for your session" />

      <div style={{ display:'flex', flexDirection:'column', gap:10, width:'100%', marginBottom:24 }}>
        {[
          { k:'restaurants', e:'🍽', l:'Restaurants', d:'Find nearby places to eat' },
          { k:'movies', e:'🎬', l:'Movies', d:'Latest movies now playing' },
          { k:'activities', e:'⚡', l:'Activities', d:'Things to do together' },
        ].map(c => (
          <button key={c.k} onClick={() => setCategory(c.k)} style={{
            ...S.optBtn,
            borderColor: category === c.k ? T.accent : T.border,
            background: category === c.k ? `${T.accent}15` : T.surface,
            color: category === c.k ? T.accent : T.text,
          }}>
            <span style={{ fontSize:26 }}>{c.e}</span>
            <div style={{ textAlign:'left' }}>
              <div style={{ fontWeight:800 }}>{c.l}</div>
              <div style={{ fontSize:12, color:T.muted }}>{c.d}</div>
            </div>
            {category === c.k && <span style={{ marginLeft:'auto', color:T.accent, fontWeight:900 }}>✓</span>}
          </button>
        ))}
      </div>

      <div style={{ width:'100%', marginBottom:20 }}>
        <p style={{ color:T.muted, fontSize:13, fontWeight:700, letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:10 }}>
          Mode
        </p>
        <div style={{ display:'flex', gap:8 }}>
          {[['couple','💑','Couple'],['group','👥','Group']].map(([k,e,l]) => (
            <button key={k} onClick={() => setMode(k)} style={{
              flex:1, padding:'12px', borderRadius:T.radius.md, border:`2px solid ${mode===k ? T.accent : T.border}`,
              background: mode===k ? `${T.accent}15` : T.surface,
              color: mode===k ? T.accent : T.text, fontSize:14, fontWeight:800, cursor:'pointer',
            }}>{e} {l}</button>
          ))}
        </div>
      </div>

      {mode === 'group' && (
        <div style={{ width:'100%', marginBottom:20 }}>
          <p style={{ color:T.muted, fontSize:13, fontWeight:700, letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:10 }}>
            Match Threshold
          </p>
          <div style={{ display:'flex', gap:8 }}>
            {[[50,'50%'],[70,'70%'],[100,'All ✓']].map(([v,l]) => (
              <button key={v} onClick={() => setThreshold(v)} style={{
                flex:1, padding:'11px', borderRadius:T.radius.md, border:`2px solid ${threshold===v ? '#4ECDC4' : T.border}`,
                background: threshold===v ? '#4ECDC422' : T.surface,
                color: threshold===v ? '#4ECDC4' : T.text, fontSize:13, fontWeight:800, cursor:'pointer',
              }}>{l}</button>
            ))}
          </div>
        </div>
      )}

      {error && <p style={S.error}>{error}</p>}
      <button onClick={handleCreate} disabled={loading} style={{ ...S.cta, opacity: loading ? 0.6 : 1 }}>
        {loading ? 'Creating...' : 'Create Session →'}
      </button>
    </div>
  );

  // ── Step 3: Share code ───────────────────────────────────────────────────────
  if (step === 3 && createdSession) return (
    <div style={S.page}>
      <StepHeader icon="🎉" title="Session Ready!" sub="Share this code with your group" />

      <div style={{
        background:T.surface, border:`1px solid ${T.border}`,
        borderRadius:T.radius.xl, padding:'28px 24px', width:'100%',
        textAlign:'center', marginBottom:20,
      }}>
        <div style={{ fontSize:12, color:T.muted, fontWeight:700, letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:10 }}>Session Code</div>
        <div style={{ fontFamily:'monospace', fontSize:46, fontWeight:900, letterSpacing:'0.25em', color:T.accent }}>
          {createdSession.code}
        </div>
        <div style={{ fontSize:13, color:T.muted, marginTop:8 }}>
          {createdSession.category} · {mode === 'couple' ? 'Couple' : `Group (${threshold}% needed)`}
        </div>
      </div>

      <div style={{ display:'flex', gap:10, width:'100%', marginBottom:12 }}>
        <button onClick={copyCode} style={{ ...S.secondBtn, flex:1 }}>📋 Copy Code</button>
        <button onClick={() => navigator.share?.({ title:'SwipeMatch', text:`Join my SwipeMatch session! Code: ${createdSession.code}` })} style={{ ...S.secondBtn, flex:1 }}>💬 Share</button>
      </div>

      <p style={{ color:T.muted, fontSize:13, textAlign:'center', marginBottom:16 }}>
        Waiting for others to join... or start now!
      </p>

      <button onClick={handleStartSession} disabled={loading} style={{ ...S.cta, opacity: loading ? 0.6 : 1 }}>
        {loading ? 'Loading...' : 'Start Swiping! →'}
      </button>
    </div>
  );

  return null;
}

// helpers
const BackBtn = ({ onClick }) => (
  <button onClick={onClick} style={{ alignSelf:'flex-start', background:'none', border:'none', color:T.muted, fontSize:17, cursor:'pointer', padding:0, marginBottom:24, fontFamily:T.font.body }}>‹ Back</button>
);
const StepHeader = ({ icon, title, sub }) => (
  <div style={{ textAlign:'center', marginBottom:28 }}>
    <div style={{ fontSize:44, marginBottom:8 }}>{icon}</div>
    <h2 style={{ fontFamily:T.font.display, fontSize:28, fontWeight:900, color:T.text, margin:'0 0 6px' }}>{title}</h2>
    <p style={{ color:T.muted, fontSize:14, margin:0 }}>{sub}</p>
  </div>
);

// ═══════════════════════════════════════════════════════════════════════════════
// HISTORY SCREEN
// ═══════════════════════════════════════════════════════════════════════════════
function HistoryScreen({ onBack }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMatchHistory()
      .then(setHistory)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ flex:1, overflowY:'auto', padding:'24px 20px' }}>
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:24 }}>
        <button onClick={onBack} style={{ background:'none', border:'none', color:T.muted, fontSize:22, cursor:'pointer', padding:0 }}>‹</button>
        <h2 style={{ fontFamily:T.font.display, fontSize:26, fontWeight:900, color:T.text, margin:0 }}>Past Decisions</h2>
      </div>

      {loading && <p style={{ color:T.muted, textAlign:'center' }}>Loading...</p>}

      {!loading && history.length === 0 && (
        <div style={{ textAlign:'center', color:T.muted, marginTop:60 }}>
          <div style={{ fontSize:52, marginBottom:12 }}>📭</div>
          <p>No matches yet! Start swiping to create history.</p>
        </div>
      )}

      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        {history.map(h => {
          const item = h.item_data || {};
          return (
            <div key={h.id} style={{
              background:T.surface, borderRadius:T.radius.md,
              border:`1px solid ${T.border}`, padding:'14px 18px',
              display:'flex', alignItems:'center', gap:14,
            }}>
              <span style={{ fontSize:32 }}>{item.emoji || '🎯'}</span>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:800, color:T.text, fontSize:15 }}>{item.name || 'Unknown'}</div>
                <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>
                  {h.sessions?.category} · {new Date(h.matched_at).toLocaleDateString()}
                </div>
              </div>
              <div style={{
                background:`${item.color || '#FFE566'}25`, color:item.color || T.accent,
                borderRadius:8, padding:'3px 10px', fontSize:11, fontWeight:800,
              }}>MATCHED ✓</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN SWIPING SCREEN
// ═══════════════════════════════════════════════════════════════════════════════
function SwipingScreen({ session, userName, members, onMatch, onHistory, onExit }) {
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [onlineMembers, setOnlineMembers] = useState(members);
  const [pendingMatches, setPendingMatches] = useState({});
  const channelRef = useRef(null);

  // ── Load items ───────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        let data = [];
        if (session.category === 'restaurants') {
          if (session.location_lat) {
            data = await fetchRestaurants(session.location_lat, session.location_lng);
          } else {
            data = await fetchRestaurants(1.3521, 103.8198); // Singapore default
          }
        } else if (session.category === 'movies') {
          data = await fetchMovies();
        } else {
          data = await fetchActivities();
        }
        setItems(data.sort(() => Math.random() - 0.5));
      } catch (e) { console.error(e); }
      setLoading(false);
    })();
  }, [session]);

  // ── Real-time subscription ───────────────────────────────────────────────────
  useEffect(() => {
    const channel = supabase
      .channel(`room:${session.id}`)
      // Listen for new votes from other users
      .on('postgres_changes', { event:'INSERT', schema:'public', table:'votes', filter:`session_id=eq.${session.id}` },
        async (payload) => {
          const vote = payload.new;
          if (vote.user_name === userName || vote.direction !== 'right') return;

          // Check if we also voted right on this item
          setPendingMatches(pm => {
            const updated = { ...pm, [vote.item_id]: (pm[vote.item_id] || 0) + 1 };
            return updated;
          });
        }
      )
      // Listen for confirmed matches
      .on('postgres_changes', { event:'INSERT', schema:'public', table:'matches', filter:`session_id=eq.${session.id}` },
        (payload) => {
          onMatch(payload.new.item_data);
        }
      )
      // Listen for new members
      .on('postgres_changes', { event:'INSERT', schema:'public', table:'session_members', filter:`session_id=eq.${session.id}` },
        (payload) => {
          setOnlineMembers(prev => [...new Set([...prev, payload.new.user_name])]);
        }
      )
      .subscribe();

    channelRef.current = channel;
    return () => { supabase.removeChannel(channel); };
  }, [session.id, userName, onMatch]);

  // ── Handle swipe ─────────────────────────────────────────────────────────────
  const handleSwipe = useCallback(async (direction, item) => {
    setIndex(i => i + 1);

    try {
      await castVote(session.id, userName, item.id, direction);

      if (direction === 'right') {
        // Check how many total right votes this item has
        const votes = await getVotesForItem(session.id, item.id);
        const rightVotes = votes.filter(v => v.direction === 'right').length;
        const needed = Math.ceil(onlineMembers.length * (session.threshold / 100));

        if (rightVotes >= needed) {
          await saveMatch(session.id, item.id, item);
          onMatch(item);
        }
      }
    } catch (e) {
      console.error('Vote error:', e);
    }
  }, [session, userName, onlineMembers.length, onMatch]);

  const currentCards = items.slice(index, index + 3);
  const progress = Math.min(100, (index / Math.max(1, items.length)) * 100);

  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
      {/* ── Top Bar ── */}
      <div style={{ padding:'14px 20px 0', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
        <button onClick={onExit} style={{ background:'none', border:'none', color:T.muted, fontSize:22, cursor:'pointer', padding:0 }}>✕</button>
        <div style={{ textAlign:'center' }}>
          <div style={{ fontFamily:T.font.display, fontWeight:900, fontSize:17, color:T.text }}>SwipeMatch</div>
          <div style={{ fontSize:10, color:T.muted, fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase' }}>
            {session.code} · {session.category}
          </div>
        </div>
        <button onClick={onHistory} style={{ background:'none', border:'none', color:T.muted, fontSize:20, cursor:'pointer', padding:0 }}>🕑</button>
      </div>

      {/* ── Progress ── */}
      <div style={{ padding:'10px 20px 0', flexShrink:0 }}>
        <div style={{ height:3, background:'rgba(255,255,255,0.08)', borderRadius:2, overflow:'hidden' }}>
          <div style={{ height:'100%', borderRadius:2, background:`linear-gradient(90deg, ${T.accent}, ${T.accentAlt})`, width:`${progress}%`, transition:'width 0.3s ease' }}/>
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', marginTop:5 }}>
          <span style={{ fontSize:11, color:T.muted, fontWeight:600 }}>{index} seen</span>
          <span style={{ fontSize:11, color:T.muted, fontWeight:600 }}>{items.length - index} left</span>
        </div>
      </div>

      {/* ── Online members ── */}
      <div style={{ padding:'8px 20px 0', flexShrink:0 }}>
        <div style={{ background:T.surface, borderRadius:T.radius.sm, padding:'8px 14px', display:'flex', alignItems:'center', gap:8, border:`1px solid ${T.border}` }}>
          <div style={{ width:7, height:7, borderRadius:'50%', background:T.yes, boxShadow:`0 0 8px ${T.yes}` }}/>
          <span style={{ fontSize:12, color:T.muted, fontWeight:600, flex:1 }}>
            {onlineMembers.filter(m => m !== userName).join(', ') || 'Waiting for others...'} {onlineMembers.length > 1 ? 'online' : ''}
          </span>
          <span style={{ fontSize:11, color:T.muted }}>👥 {onlineMembers.length}</span>
        </div>
      </div>

      {/* ── Card Stack ── */}
      <div style={{ flex:1, padding:'16px 20px', position:'relative' }}>
        {loading && (
          <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:12 }}>
            <div style={{ fontSize:40, animation:'spin 1s linear infinite' }}>⚙️</div>
            <p style={{ color:T.muted, fontSize:14 }}>Loading {session.category}...</p>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </div>
        )}

        {!loading && currentCards.length === 0 && (
          <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:12, textAlign:'center', padding:24 }}>
            <div style={{ fontSize:56 }}>🤷</div>
            <h3 style={{ fontFamily:T.font.display, color:T.text, margin:0 }}>All out of options!</h3>
            <p style={{ color:T.muted, margin:'8px 0 20px' }}>Try restarting with the same cards</p>
            <button onClick={() => setIndex(0)} style={S.cta}>🔄 Restart</button>
          </div>
        )}

        {!loading && currentCards.map((item, i) => (
          <SwipeCard
            key={item.id}
            item={item}
            onSwipe={handleSwipe}
            isTop={i === 0}
            stackIndex={i}
          />
        ))}
      </div>

      {/* ── Action Buttons ── */}
      {!loading && currentCards.length > 0 && (
        <div style={{ padding:'0 20px 32px', display:'flex', gap:16, alignItems:'center', justifyContent:'center', flexShrink:0 }}>
          <ActionBtn color={T.no} icon="✕" size={64} shadow onClick={() => handleSwipe('left', currentCards[0])} />
          <ActionBtn color={T.muted} icon="⏩" size={48} onClick={() => setIndex(i => i + 1)} />
          <ActionBtn color={T.yes} icon="♥" size={64} shadow onClick={() => handleSwipe('right', currentCards[0])} />
        </div>
      )}
    </div>
  );
}

const ActionBtn = ({ color, icon, size, shadow, onClick }) => (
  <button onClick={onClick} style={{
    width:size, height:size, borderRadius:'50%', border:`2px solid ${color}55`,
    background:`${color}18`, color:color,
    fontSize: size > 50 ? 26 : 18,
    cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
    boxShadow: shadow ? `0 4px 20px ${color}33` : 'none',
    transition:'transform 0.1s, box-shadow 0.1s',
    flexShrink:0,
  }}>{icon}</button>
);

// ═══════════════════════════════════════════════════════════════════════════════
// ROOT APP
// ═══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [screen, setScreen] = useState('setup');   // 'setup' | 'swiping' | 'match' | 'history'
  const [sessionData, setSessionData] = useState(null);
  const [match, setMatch] = useState(null);
  const [confetti, setConfetti] = useState(false);

  const handleStart = ({ session, userName, members }) => {
    setSessionData({ session, userName, members });
    setScreen('swiping');
  };

  const handleMatch = useCallback((item) => {
    setMatch(item);
    setConfetti(true);
    setScreen('match');
    setTimeout(() => setConfetti(false), 4000);
  }, []);

  return (
    <div style={{
      width:'100%', maxWidth:430, minHeight:'100vh', height:'100%',
      background:T.bg,
      fontFamily:T.font.body,
      color:T.text,
      display:'flex', flexDirection:'column',
      position:'relative', overflow:'hidden',
    }}>
      <Confetti active={confetti} />

      {screen === 'setup' && <SetupScreen onStart={handleStart} />}

      {screen === 'swiping' && sessionData && (
        <SwipingScreen
          {...sessionData}
          onMatch={handleMatch}
          onHistory={() => setScreen('history')}
          onExit={() => setScreen('setup')}
        />
      )}

      {screen === 'match' && match && (
        <MatchScreen
          match={match}
          session={sessionData?.session}
          members={sessionData?.members || []}
          onContinue={() => setScreen('swiping')}
        />
      )}

      {screen === 'history' && (
        <HistoryScreen onBack={() => setScreen('swiping')} />
      )}
    </div>
  );
}

// ─── Shared Styles ────────────────────────────────────────────────────────────
const S = {
  page: {
    flex:1, display:'flex', flexDirection:'column',
    alignItems:'center', justifyContent:'center',
    padding:'40px 24px', overflowY:'auto',
  },
  bigBtn: {
    padding:'18px 20px', borderRadius:T.radius.lg,
    border:`1px solid ${T.border}`, background:T.surface,
    cursor:'pointer', display:'flex', alignItems:'center', gap:16,
    width:'100%', transition:'background 0.15s',
  },
  optBtn: {
    padding:'14px 18px', borderRadius:T.radius.md,
    border:`2px solid ${T.border}`, background:T.surface,
    cursor:'pointer', display:'flex', alignItems:'center', gap:14,
    width:'100%', fontSize:15, transition:'all 0.15s',
  },
  input: {
    width:'100%', padding:'16px 18px', borderRadius:T.radius.md,
    border:`1px solid ${T.border}`, background:T.surface,
    color:T.text, fontSize:16, outline:'none', marginBottom:20,
    fontFamily:'inherit', boxSizing:'border-box',
  },
  cta: {
    width:'100%', padding:'17px', borderRadius:T.radius.md, border:'none',
    background:`linear-gradient(135deg, ${T.accent}, ${T.accentAlt})`,
    color:'#1a1a2e', fontSize:16, fontWeight:900, cursor:'pointer',
    boxShadow:`0 8px 32px ${T.accent}35`,
    fontFamily:'inherit',
  },
  secondBtn: {
    padding:'13px', borderRadius:T.radius.md,
    border:`1px solid ${T.border}`, background:T.surface,
    color:T.text, fontSize:14, fontWeight:700, cursor:'pointer',
    fontFamily:'inherit',
  },
  error: { color:T.accentAlt, fontSize:13, marginBottom:12, textAlign:'center' },
};
