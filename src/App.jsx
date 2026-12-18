import { useState } from 'react';
import { Home, MessageCircle, Smile, Box, Settings, Brain, Info, Camera, Mic, Volume2, Gift, Heart, Send, Sparkles, Menu } from 'lucide-react';

const moods = [
  { name: 'Happy', emoji: '😊', note: 'She feels cheerful!' },
  { name: 'Angry', emoji: '😠', note: 'She needs a little space.' },
  { name: 'Sad', emoji: '🥺', note: 'A gentle check-in may help.' },
  { name: 'Excited', emoji: '🤩', note: 'She is full of energy!' },
  { name: 'Shy', emoji: '☺️', note: 'She is feeling bashful.' },
];

export default function App() {
  const [active, setActive] = useState('Home');
  const [mood, setMood] = useState(moods[0]);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([{ from: 'avatar', text: 'Hi! I’m your little companion. How are you today? 💜' }]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);

  const nav = [
    [Home, 'Home'], [MessageCircle, 'Chat'], [Smile, 'Emotions'], [Box, '3D Avatar'],
    [Settings, 'Settings'], [Brain, 'Memory'], [Info, 'About']
  ];

  function sendMessage(e) {
    e.preventDefault();
    const clean = message.trim();
    if (!clean) return;
    setMessages(old => [...old, { from: 'user', text: clean }, { from: 'avatar', text: 'I’m listening 💜 Tell me more!' }]);
    setMessage('');
  }

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark">♡</div><div className="brand-name">My Baby AI</div><small>Your little virtual companion</small></div>
      <nav>{nav.map(([Icon, label]) => <button key={label} className={active === label ? 'nav-item selected' : 'nav-item'} onClick={() => {setActive(label); setMenuOpen(false);}}><Icon size={18}/><span>{label}</span></button>)}</nav>
      <div className="profile"><div className="avatar-mini">♡</div><div><b>Your Companion</b><small><i/> Ready to chat</small></div></div>
    </aside>

    <main className="main">
      <header className="topbar">
        <button className="icon-button mobile-menu" onClick={() => setMenuOpen(!menuOpen)}><Menu/></button>
        <div className="top-title"><Sparkles size={17}/> Together, one moment at a time</div>
        <div className="online"><i/> Companion ready</div>
      </header>

      <section className="dashboard">
        <div className="left-column">
          <article className="panel mood-panel">
            <h3><Heart size={17}/> Her current mood</h3>
            <div className="mood-big">{mood.emoji}</div>
            <h2>{mood.name}</h2><p>{mood.note}</p>
            <div className="mood-track"><span style={{width: mood.name === 'Happy' ? '92%' : '58%'}}/></div>
            <small className="muted">Demo mood state · not camera-detected</small>
          </article>
          <article className="panel">
            <h3><Sparkles size={17}/> Try a reaction</h3>
            <div className="mood-grid">{moods.map(item => <button key={item.name} className="mood-choice" onClick={() => setMood(item)}><span>{item.emoji}</span>{item.name}</button>)}</div>
          </article>
          <article className="panel toggles">
            <h3><Camera size={17}/> Live features</h3>
            <button onClick={() => setCameraOn(!cameraOn)}><Camera size={17}/> Camera preview <b className={cameraOn ? 'on' : ''}>{cameraOn ? 'ON' : 'OFF'}</b></button>
            <button onClick={() => setVoiceOn(!voiceOn)}><Mic size={17}/> Voice mode <b className={voiceOn ? 'on' : ''}>{voiceOn ? 'ON' : 'OFF'}</b></button>
            <small className="muted">These are interface toggles in this starter build.</small>
          </article>
        </div>

        <section className="stage">
          <div className="stage-glow"/>
          <div className="floating-heart heart-one">♥</div><div className="floating-heart heart-two">♡</div>
          <div className="avatar-stage" aria-label="3D companion placeholder">
            <div className="avatar-hair">◡</div><div className="avatar-face"><span>⌒</span><b>ᴗ</b><span>⌒</span></div>
            <div className="avatar-body"><div className="crown">♕</div><div className="hoodie">♡</div></div>
            <div className="avatar-feet"><span/><span/></div>
          </div>
          <div className="stage-caption"><b>My Baby AI</b><span>{mood.emoji} {mood.name} · Demo avatar</span></div>
          <div className="stage-actions"><button onClick={() => setVoiceOn(!voiceOn)}><Mic/>{voiceOn ? 'Voice on' : 'Talk to her'}</button><button onClick={() => setMood(moods[3])}><Gift/> Surprise</button></div>
        </section>

        <div className="right-column">
          <article className="panel chat-panel">
            <h3><MessageCircle size={17}/> Chat with her <Heart size={14}/></h3>
            <div className="messages">{messages.map((m, i) => <div key={i} className={`bubble ${m.from}`}>{m.text}</div>)}</div>
            <form className="chat-form" onSubmit={sendMessage}><input value={message} onChange={e => setMessage(e.target.value)} placeholder="Type a message..." aria-label="Message"/><button aria-label="Send message"><Send size={18}/></button></form>
          </article>
          <article className="panel reactions">
            <h3><Heart size={17}/> Her reactions</h3>
            <div className="reaction-row">{moods.map(item => <button key={item.name} onClick={() => setMood(item)}><span>{item.emoji}</span><small>{item.name}</small></button>)}</div>
          </article>
          <article className="panel quick-actions">
            <h3><Sparkles size={17}/> Quick actions</h3>
            <div><button onClick={() => setMood(moods[0])}>💗<small>Cheer up</small></button><button onClick={() => setMood(moods[3])}>⭐<small>Excite her</small></button><button onClick={() => setMood(moods[4])}>🌸<small>Say hello</small></button></div>
          </article>
        </div>
      </section>
      <footer>MY BABY AI <span>·</span> v0.1.0 <span>·</span> Interface prototype</footer>
    </main>
  </div>;
}
