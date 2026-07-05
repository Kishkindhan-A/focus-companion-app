import { useState, useEffect, useCallback } from 'react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import './index.css';

// --- UTILS ---
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// --- MOCK CLOUD BACKEND ---
const MOCK_CLOUD = {
  getUser: (email, password) => {
    const users = JSON.parse(localStorage.getItem('cloudUsersData') || '{}');
    const user = users[email];
    if (user && user.password === password) return user;
    return null;
  },
  createUser: (email, password, profile) => {
    const users = JSON.parse(localStorage.getItem('cloudUsersData') || '{}');
    if (users[email]) return false;
    const defaultData = { 
      points: 100, xp: 0, trees: 0, totalHours: 0,
      hp: 100, lastFocusDate: null, streak: 0,
      attributes: { intellect: 0, strength: 0, spirit: 0 },
      tags: {}, unlockedTrees: ['default'], history: [], todos: [],
      dailyQuests: [
        { id: 'q1', text: 'Focus for 30 mins', target: 30, current: 0, reward: 50, completed: false },
        { id: 'q2', text: 'Complete 2 tasks', target: 2, current: 0, reward: 100, completed: false }
      ]
    };
    users[email] = { password, profile, data: defaultData };
    localStorage.setItem('cloudUsersData', JSON.stringify(users));
    return users[email];
  },
  updateUserData: (email, data) => {
    const users = JSON.parse(localStorage.getItem('cloudUsersData') || '{}');
    if (users[email]) {
      users[email].data = data;
      localStorage.setItem('cloudUsersData', JSON.stringify(users));
    }
  },
  updateUserProfile: (email, profile) => {
    const users = JSON.parse(localStorage.getItem('cloudUsersData') || '{}');
    if (users[email]) {
      users[email].profile = profile;
      localStorage.setItem('cloudUsersData', JSON.stringify(users));
    }
  },
  getAllUsers: () => {
    return JSON.parse(localStorage.getItem('cloudUsersData') || '{}');
  },
  deleteUser: (email) => {
    const users = JSON.parse(localStorage.getItem('cloudUsersData') || '{}');
    delete users[email];
    localStorage.setItem('cloudUsersData', JSON.stringify(users));
  }
};

// --- RPG LEVELING LOGIC ---
const calculateRPGLevel = (xp) => {
  if (!xp) return { level: 1, currentXP: 0, nextLevelXP: 100, progress: 0 };
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  const xpForCurrentLevel = Math.pow(level - 1, 2) * 100;
  const xpForNextLevel = Math.pow(level, 2) * 100;
  const currentXP = xp - xpForCurrentLevel;
  const requiredXP = xpForNextLevel - xpForCurrentLevel;
  const progress = (currentXP / requiredXP) * 100;
  
  return { level, currentXP, nextLevelXP: requiredXP, progress, totalXP: xp };
};

const getLevelTitle = (level) => {
  if (level < 3) return "Novice Focus";
  if (level < 6) return "Apprentice";
  if (level < 10) return "Dedicated Scholar";
  if (level < 15) return "Master of Time";
  return "Grandmaster Focus";
};

// ==========================================
// SVGs: PRO VERSIONS (Replaced Emojis with Custom SVGs)
// ==========================================
const SVGContainer = ({ children, animate = true }) => (
  <div style={{ width: '120px', height: '120px' }} className={animate ? "animate-float" : ""}>
    {children}
  </div>
);

const RecruitIcon = ({ animate }) => (
  <SVGContainer animate={animate}>
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="45" fill="#94A3B8" />
      <path d="M35 45H65M35 55H65" stroke="white" strokeWidth="6" strokeLinecap="round" />
      <circle cx="40" cy="35" r="4" fill="white" />
      <circle cx="60" cy="35" r="4" fill="white" />
    </svg>
  </SVGContainer>
);

const KnightIcon = ({ animate }) => (
  <SVGContainer animate={animate}>
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M50 5 L85 25 L85 75 L50 95 L15 75 L15 25 Z" fill="#334155" />
      <rect x="30" y="30" width="40" height="10" fill="#94A3B8" />
      <rect x="45" y="40" width="10" height="30" fill="#94A3B8" />
    </svg>
  </SVGContainer>
);

const WizardIcon = ({ animate }) => (
  <SVGContainer animate={animate}>
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M50 10 L80 80 L20 80 Z" fill="#7C3AED" />
      <circle cx="50" cy="55" r="10" fill="#FDE047" />
      <path d="M20 80 Q50 95 80 80" stroke="#7C3AED" strokeWidth="5" fill="none" />
    </svg>
  </SVGContainer>
);

const CyberpunkIcon = ({ animate }) => (
  <SVGContainer animate={animate}>
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="15" y="25" width="70" height="50" rx="10" fill="#1E293B" stroke="#06B6D4" strokeWidth="3" />
      <path d="M25 40 H75" stroke="#06B6D4" strokeWidth="2" />
      <rect x="30" y="45" width="10" height="10" fill="#F43F5E" />
      <rect x="60" y="45" width="10" height="10" fill="#F43F5E" />
    </svg>
  </SVGContainer>
);

const ForestIcon = ({ animate }) => (
  <SVGContainer animate={animate}>
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M50 15 L85 85 L15 85 Z" fill="#059669" />
      <path d="M50 35 L75 85 L25 85 Z" fill="#10B981" />
      <rect x="45" y="85" width="10" height="10" fill="#065F46" />
    </svg>
  </SVGContainer>
);

const GoldIcon = ({ animate }) => (
  <SVGContainer animate={animate}>
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="40" fill="#F59E0B" />
      <path d="M30 50 Q50 20 70 50 Q50 80 30 50" fill="#FEF3C7" opacity="0.6" />
      <circle cx="50" cy="50" r="10" fill="#FEF3C7" />
    </svg>
  </SVGContainer>
);

// --- THEME DIRECTORY ---
const THEMES = {
  kid: {
    name: 'Cartoon Playground',
    seedling: RecruitIcon,
    completed: ForestIcon,
    failed: RecruitIcon,
    shop: {
      default: { id: 'default', name: 'Monster', component: ForestIcon, cost: 0 },
      water: { id: 'water', name: 'Water Pet', component: ForestIcon, cost: 100 },
      fire: { id: 'fire', name: 'Fire Pet', component: GoldIcon, cost: 250 },
    }
  },
  adult: {
    name: "The Hero's Journey",
    seedling: RecruitIcon,
    completed: KnightIcon,
    failed: RecruitIcon,
    shop: {
      default: { id: 'default', name: 'Knight', component: KnightIcon, cost: 0 },
      wizard: { id: 'wizard', name: 'Wizard', component: WizardIcon, cost: 200 },
      cyberpunk: { id: 'cyberpunk', name: 'Cyberpunk', component: CyberpunkIcon, cost: 500 },
    }
  },
  senior: {
    name: 'The Zen Hatchery',
    seedling: RecruitIcon,
    completed: ForestIcon,
    failed: RecruitIcon,
    shop: {
      default: { id: 'default', name: 'Spirit Bird', component: ForestIcon, cost: 0 },
      forest: { id: 'forest', name: 'Forest Egg', component: ForestIcon, cost: 100 },
      gold: { id: 'gold', name: 'Gold Egg', component: GoldIcon, cost: 250 },
    }
  }
};


// --- AUTHENTICATION SCREEN ---
const AuthScreen = ({ onLogin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Prefer not to say');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Email and password are required.'); return; }
    if (!isValidEmail(email)) { setError('Please enter a valid email address.'); return; }
    if (email === 'admin@focus.com' && password === 'admin123') { onLogin(email, null, null); return; }

    if (isSignUp) {
      if (!name || !age) { setError('Name and Age are required.'); return; }
      const user = MOCK_CLOUD.createUser(email, password, { name, age, gender });
      if (!user) setError('Email is already registered.'); else onLogin(email, user.data, user.profile);
    } else {
      const user = MOCK_CLOUD.getUser(email, password);
      if (!user) setError('Incorrect email or password.'); else onLogin(email, user.data, user.profile);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', justifyContent: 'center', padding: '20px', background: 'var(--color-bg)', overflowY: 'auto' }}>
      <div className="glass-card" style={{ padding: '30px 20px', maxWidth: '400px', width: '100%', margin: '20px auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ width: '64px', height: '64px', background: 'var(--color-primary)', borderRadius: '18px', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 16px rgba(16, 185, 129, 0.2)' }}>
            <span style={{ fontSize: '2rem' }}>🎯</span>
          </div>
          <h2 className="text-gradient" style={{ margin: 0, fontSize: '1.5rem' }}>Focus Companion</h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>{isSignUp ? 'Start your focus journey' : 'Welcome back'}</p>
        </div>

        <div style={{ display: 'flex', gap: '6px', marginBottom: '20px', background: '#f1f5f9', padding: '4px', borderRadius: '12px' }}>
          {['Sign In', 'Sign Up'].map((label, idx) => (
            <button key={label} type="button" style={{ flex: 1, padding: '8px', border: 'none', background: (isSignUp === (idx === 1)) ? 'white' : 'transparent', borderRadius: '8px', fontWeight: '600', color: (isSignUp === (idx === 1)) ? 'var(--color-primary)' : 'var(--color-text-muted)', cursor: 'pointer', boxShadow: (isSignUp === (idx === 1)) ? '0 2px 8px rgba(0,0,0,0.05)' : 'none', transition: 'all 0.2s', fontSize: '0.9rem' }} onClick={() => {setIsSignUp(idx === 1); setError('');}}>
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input className="input-field" type="email" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)} style={{ padding: '12px' }} />
          <input className="input-field" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} style={{ padding: '12px' }} />
          
          {isSignUp && (
            <>
              <input className="input-field" type="text" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} style={{ padding: '12px' }} />
              <div style={{ display: 'flex', gap: '10px' }}>
                <input className="input-field" type="number" placeholder="Age" value={age} onChange={e => setAge(e.target.value)} style={{ flex: 1, padding: '12px' }} />
                <select className="input-field" value={gender} onChange={e => setGender(e.target.value)} style={{ flex: 1.5, padding: '12px' }}>
                  <option value="Prefer not to say">Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
            </>
          )}
          
          {error && <p style={{ color: 'var(--color-danger)', fontSize: '0.85rem', margin: '4px 0', fontWeight: '600', textAlign: 'center' }}>{error}</p>}
          
          <button type="submit" className="btn" style={{ padding: '14px', marginTop: '12px', fontSize: '1rem' }}>
            {isSignUp ? 'Create Account' : 'Log In'}
          </button>
        </form>
      </div>
    </div>
  );
};

// --- HELP BOT COMPONENT ---
const HelpBot = ({ userName }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([{ sender: 'bot', text: `Hi ${userName.split(' ')[0]}! Need help?` }]);
  const [input, setInput] = useState('');

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setMessages(prev => [...prev, { sender: 'user', text: input.trim() }]);
    setInput('');
    setTimeout(() => {
      let botResponse = "Ask me about timers, quests, or stats!";
      if (input.toLowerCase().includes('timer')) botResponse = "Set a timer and stay focused!";
      setMessages(prev => [...prev, { sender: 'bot', text: botResponse }]);
    }, 600);
  };

  return (
    <>
      <button onClick={() => setIsOpen(true)} className="btn animate-float" style={{ position: 'absolute', bottom: '100px', right: '20px', width: '52px', height: '52px', borderRadius: '26px', background: 'var(--color-accent)', padding: 0, fontSize: '1.4rem', zIndex: 1000, display: isOpen ? 'none' : 'flex' }}>💬</button>
      {isOpen && (
        <div className="glass-card" style={{ position: 'absolute', bottom: '100px', right: '20px', width: '280px', height: '380px', display: 'flex', flexDirection: 'column', zIndex: 1000, overflow: 'hidden' }}>
          <div style={{ background: 'var(--color-accent)', color: 'white', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ margin: 0, fontSize: '0.9rem' }}>Focus Guide</h4>
            <button onClick={() => setIsOpen(false)} style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ flex: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start', background: msg.sender === 'user' ? 'var(--color-accent)' : '#f1f5f9', color: msg.sender === 'user' ? 'white' : 'var(--color-text-main)', padding: '8px 12px', borderRadius: '12px', maxWidth: '85%', fontSize: '0.85rem' }}>{msg.text}</div>
            ))}
          </div>
          <form onSubmit={handleSend} style={{ padding: '10px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '6px' }}>
            <input type="text" value={input} onChange={e => setInput(e.target.value)} placeholder="Help..." className="input-field" style={{ padding: '8px 12px', fontSize: '0.85rem' }} />
            <button type="submit" className="btn" style={{ padding: '8px', width: '36px', height: '36px', background: 'var(--color-accent)' }}>➔</button>
          </form>
        </div>
      )}
    </>
  );
};

// --- TAB COMPONENTS ---

const HomeTab = ({ stats, setStats, theme, selectedCompanion, formatTime }) => {
  const [status, setStatus] = useState(() => {
    const end = localStorage.getItem('focusExpectedEndTime');
    return (end && Date.now() < parseInt(end, 10)) ? 'running' : 'idle';
  });
  const [timeLeft, setTimeLeft] = useState(() => {
    const end = localStorage.getItem('focusExpectedEndTime');
    if (end) {
      const rem = Math.floor((parseInt(end, 10) - Date.now()) / 1000);
      return rem > 0 ? rem : 0;
    }
    return 25 * 60;
  });
  const [selectedDuration, setSelectedDuration] = useState(25);
  const [selectedTaskId, setSelectedTaskId] = useState('');

  const handleSuccess = useCallback(async (durationMins, taskId) => {
    localStorage.removeItem('focusExpectedEndTime'); localStorage.removeItem('focusDuration'); localStorage.removeItem('focusTaskId');
    setStatus('completed'); setTimeLeft(0); await Haptics.vibrate({ duration: 1500 });
    setStats(prev => {
      const earnedOP = durationMins * 10;
      const updatedQuests = (prev.dailyQuests || []).map(q => {
        if (q.id === 'q1') { const newCurrent = Math.min(q.target, q.current + durationMins); return { ...q, current: newCurrent, completed: newCurrent >= q.target }; }
        if (q.id === 'q2' && taskId) { const newCurrent = Math.min(q.target, q.current + 1); return { ...q, current: newCurrent, completed: newCurrent >= q.target }; }
        return q;
      });
      return { ...prev, points: prev.points + earnedOP, xp: (prev.xp || 0) + earnedOP, trees: prev.trees + 1, totalHours: prev.totalHours + (durationMins / 60), todos: (prev.todos || []).map(t => t.id === taskId ? { ...t, completed: true } : t), dailyQuests: updatedQuests, lastFocusDate: new Date().toISOString(), history: [{ date: new Date().toISOString(), duration: durationMins, taskId }, ...(prev.history || [])] };
    });
  }, [setStats]);

  useEffect(() => {
    let interval;
    if (status === 'running') {
      interval = setInterval(() => {
        const end = localStorage.getItem('focusExpectedEndTime');
        if (end) {
          const rem = Math.floor((parseInt(end, 10) - Date.now()) / 1000);
          if (rem <= 0) { clearInterval(interval); handleSuccess(parseInt(localStorage.getItem('focusDuration') || '25'), localStorage.getItem('focusTaskId')); }
          else setTimeLeft(rem);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [status, handleSuccess]);

  const startFocus = async () => {
    const end = Date.now() + selectedDuration * 60 * 1000;
    localStorage.setItem('focusExpectedEndTime', end.toString()); localStorage.setItem('focusDuration', selectedDuration.toString()); localStorage.setItem('focusTaskId', selectedTaskId);
    setStatus('running'); setTimeLeft(selectedDuration * 60); await Haptics.impact({ style: ImpactStyle.Medium });
  };

  const Companion = theme.shop[selectedCompanion]?.component || theme.completed;

  return (
    <div style={{ paddingBottom: '20px' }}>
      <div className="glass-card" style={{ padding: '24px 16px', textAlign: 'center', marginBottom: '20px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}><Companion animate={status === 'running'} /></div>
        <h1 style={{ fontSize: '4rem', margin: '0', color: 'var(--color-primary)', letterSpacing: '-2px' }}>{status === 'idle' ? formatTime(selectedDuration * 60) : formatTime(timeLeft)}</h1>
        <p style={{ color: 'var(--color-text-muted)', fontWeight: '600', marginBottom: '20px', fontSize: '0.9rem' }}>{status === 'running' ? "Deep Focus..." : "Ready to focus?"}</p>
        {status === 'idle' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input type="number" className="input-field" value={selectedDuration} onChange={e => setSelectedDuration(Number(e.target.value))} style={{ flex: 1, textAlign: 'center', fontSize: '1.1rem', fontWeight: 'bold' }} />
              <button className="btn" onClick={startFocus} style={{ flex: 2 }}>Start</button>
            </div>
            <select className="input-field" value={selectedTaskId} onChange={e => setSelectedTaskId(e.target.value)} style={{ fontSize: '0.9rem' }}>
              <option value="">Task (Optional)</option>
              {stats.todos.filter(t => !t.completed).map(t => <option key={t.id} value={t.id}>{t.text}</option>)}
            </select>
          </div>
        ) : <button className="btn btn-danger" onClick={() => setStatus('idle')} style={{ width: '100%' }}>Stop</button>}
      </div>

      <div className="glass-card" style={{ padding: '16px' }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}><span>📅</span> Quests</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {(stats.dailyQuests || []).map(q => (
            <div key={q.id} style={{ padding: '10px', background: q.completed ? 'rgba(16, 185, 129, 0.1)' : '#f8fafc', borderRadius: '12px', border: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.85rem' }}>
                <span style={{ fontWeight: '600' }}>{q.text}</span>
                <span style={{ color: 'var(--color-primary)', fontWeight: '700' }}>+{q.reward} OP</span>
              </div>
              <div style={{ width: '100%', background: '#e2e8f0', height: '5px', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${(q.current / q.target) * 100}%`, background: 'var(--color-primary)', height: '100%' }}></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ShopTab = ({ stats, setStats, theme, selectedCompanion, setSelectedCompanion }) => {
  const buy = (id, cost) => {
    if (stats.points >= cost) {
      setStats(prev => ({ ...prev, points: prev.points - cost, unlockedTrees: [...prev.unlockedTrees, id] }));
      setSelectedCompanion(id);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
      {Object.values(theme.shop).map(item => {
        const isUnlocked = stats.unlockedTrees.includes(item.id);
        const CompanionIcon = item.component;
        return (
          <div key={item.id} className="glass-card" style={{ padding: '16px', textAlign: 'center', opacity: isUnlocked ? 1 : 0.8 }}>
            <div style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '8px', transform: 'scale(0.6)' }}><CompanionIcon animate={false} /></div>
            <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem' }}>{item.name}</h4>
            <button className="btn" onClick={() => isUnlocked ? setSelectedCompanion(item.id) : buy(item.id, item.cost)} disabled={!isUnlocked && stats.points < item.cost} style={{ width: '100%', padding: '6px', fontSize: '0.8rem', background: isUnlocked ? (selectedCompanion === item.id ? 'var(--color-accent)' : 'var(--color-primary)') : 'var(--color-primary)' }}>
              {isUnlocked ? (selectedCompanion === item.id ? 'Active' : 'Equip') : `${item.cost} OP`}
            </button>
          </div>
        );
      })}
    </div>
  );
};

const StatsTab = ({ stats }) => {
  const rpg = calculateRPGLevel(stats.xp);
  const leaderboard = [
    { name: 'Alex Focus', xp: 4500 }, { name: 'Maria Study', xp: 3200 }, { name: 'Zen Master', xp: 2800 }, { name: 'You', xp: stats.xp }
  ].sort((a, b) => b.xp - a.xp);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="glass-card" style={{ padding: '20px', background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)', color: 'white' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div><p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.7 }}>RANK</p><h2 style={{ margin: 0, fontSize: '1.4rem' }}>{getLevelTitle(rpg.level)}</h2></div>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold' }}>{rpg.level}</div>
        </div>
        <div style={{ width: '100%', background: 'rgba(255,255,255,0.1)', height: '8px', borderRadius: '4px', overflow: 'hidden', marginBottom: '6px' }}><div style={{ width: `${rpg.progress}%`, background: 'var(--color-primary-light)', height: '100%' }}></div></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', opacity: 0.8 }}><span>{rpg.currentXP} XP</span><span>Next: Lv {rpg.level + 1}</span></div>
      </div>

      <div style={{ display: 'flex', gap: '12px' }}>
        <div className="glass-card" style={{ flex: 1, padding: '16px', textAlign: 'center' }}><span style={{ fontSize: '1.5rem' }}>🔥</span><h3 style={{ margin: '4px 0 0', fontSize: '1.2rem' }}>{stats.streak || 0}</h3><p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Streak</p></div>
        <div className="glass-card" style={{ flex: 1, padding: '16px', textAlign: 'center' }}><span style={{ fontSize: '1.5rem' }}>⭐</span><h3 style={{ margin: '4px 0 0', fontSize: '1.2rem' }}>{stats.totalHours.toFixed(1)}h</h3><p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Focused</p></div>
      </div>

      <div className="glass-card" style={{ padding: '16px' }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem' }}>Leaderboard</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {leaderboard.map((u, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', background: u.name === 'You' ? 'rgba(99, 102, 241, 0.05)' : '#f8fafc', borderRadius: '10px', border: u.name === 'You' ? '1px solid var(--color-accent)' : '1px solid #f1f5f9' }}>
              <div style={{ width: '24px', height: '24px', borderRadius: '6px', background: i < 3 ? 'var(--color-primary)' : '#e2e8f0', color: i < 3 ? 'white' : '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.75rem' }}>{i + 1}</div>
              <span style={{ flex: 1, fontWeight: '600', fontSize: '0.9rem' }}>{u.name}</span><span style={{ color: 'var(--color-text-muted)', fontWeight: '700', fontSize: '0.9rem' }}>{u.xp} XP</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- MAIN APP COMPONENT ---
function MainApp({ onLogout, userEmail, initialStats, userProfile }) {
  const [stats, setStats] = useState(initialStats || {
    points: 100, xp: 0, trees: 0, totalHours: 0, hp: 100, lastFocusDate: null, streak: 0,
    attributes: { intellect: 0, strength: 0, spirit: 0 },
    tags: {}, unlockedTrees: ['default'], history: [], todos: [],
    dailyQuests: [
      { id: 'q1', text: 'Focus for 30 mins', target: 30, current: 0, reward: 50, completed: false },
      { id: 'q2', text: 'Complete 2 tasks', target: 2, current: 0, reward: 100, completed: false }
    ]
  });

  const [currentTab, setCurrentTab] = useState('home');
  const [selectedCompanion, setSelectedCompanion] = useState('default');

  const safeProfile = userProfile || { name: 'User', age: 25 };
  const userAge = Number(safeProfile.age) || 25;
  let themeKey = 'adult'; if (userAge < 15) themeKey = 'kid'; else if (userAge > 45) themeKey = 'senior';
  const theme = THEMES[themeKey];

  useEffect(() => { MOCK_CLOUD.updateUserData(userEmail, stats); }, [stats, userEmail]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', background: 'var(--color-bg)' }}>
      <div style={{ padding: '16px 20px 0 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', fontSize: '0.9rem' }}>{calculateRPGLevel(stats.xp).level}</div>
          <div><h4 style={{ margin: 0, fontSize: '0.85rem' }}>{safeProfile.name}</h4><div style={{ width: '50px', height: '3px', background: '#e2e8f0', borderRadius: '2px', marginTop: '3px', overflow: 'hidden' }}><div style={{ width: `${stats.hp}%`, background: 'var(--color-danger)', height: '100%' }}></div></div></div>
        </div>
        <div className="glass-card" style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: '700', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}><span>✨</span> {stats.points}</div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px 100px 20px' }}>
        {currentTab === 'home' && <HomeTab stats={stats} setStats={setStats} theme={theme} selectedCompanion={selectedCompanion} formatTime={formatTime} />}
        {currentTab === 'shop' && <ShopTab stats={stats} setStats={setStats} theme={theme} selectedCompanion={selectedCompanion} setSelectedCompanion={setSelectedCompanion} />}
        {currentTab === 'analytics' && <StatsTab stats={stats} />}
        {currentTab === 'profile' && (
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ marginTop: 0, fontSize: '1.1rem' }}>Me</h3>
            <div className="setting-row" style={{ fontSize: '0.9rem' }}><span>User</span> <strong>{safeProfile.name}</strong></div>
            <div className="setting-row" style={{ fontSize: '0.9rem' }}><span>Mail</span> <strong style={{fontSize:'0.75rem'}}>{userEmail}</strong></div>
            <button className="btn btn-danger" onClick={onLogout} style={{ width: '100%', marginTop: '24px', padding: '12px' }}>Logout</button>
          </div>
        )}
      </div>

      <div className="bottom-nav">
        {[
          { id: 'home', icon: '🏠', label: 'Home' },
          { id: 'shop', icon: '🛒', label: 'Shop' },
          { id: 'analytics', icon: '📊', label: 'Stats' },
          { id: 'profile', icon: '👤', label: 'Me' }
        ].map(tab => (
          <div key={tab.id} className={`nav-item ${currentTab === tab.id ? 'active' : ''}`} onClick={() => setCurrentTab(tab.id)}>
            <span className="nav-icon">{tab.icon}</span><span style={{fontSize:'0.65rem'}}>{tab.label}</span>
          </div>
        ))}
      </div>
      <HelpBot userName={safeProfile.name} />
    </div>
  );
}

// --- ROOT APP ---
export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('currentUserSession');
    return saved ? JSON.parse(saved) : null;
  });

  if (!currentUser) return <AuthScreen onLogin={(email, data, profile) => {
    const user = { email, data, profile };
    setCurrentUser(user);
    localStorage.setItem('currentUserSession', JSON.stringify(user));
  }} />;

  return <MainApp userEmail={currentUser.email} initialStats={currentUser.data} userProfile={currentUser.profile} onLogout={() => {
    setCurrentUser(null);
    localStorage.removeItem('currentUserSession');
  }} />;
}
