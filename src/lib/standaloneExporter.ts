import { ProposalConfig } from '../types/proposal';

// Safely inline local generated asset images into base64 data URIs when exporting standalone HTML
async function maybeInlineLocalImage(url: string): Promise<string> {
  if (!url.startsWith('/src/assets/')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : url);
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

function escapeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

export async function generateStandaloneHtml(config: ProposalConfig): Promise<string> {
  const [questionGif, celebrationGif] = await Promise.all([
    maybeInlineLocalImage(config.questionGif),
    maybeInlineLocalImage(config.celebrationGif),
  ]);

  const bakedConfig: ProposalConfig = {
    ...config,
    questionGif,
    celebrationGif,
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${bakedConfig.recipientName ? `For ${bakedConfig.recipientName} — ` : ''}${bakedConfig.question.replace(/</g, '&lt;')}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Silkscreen:wght@400;700&display=swap" rel="stylesheet" />
  <style>
    html, body { min-height: 100%; overflow-x: clip; margin: 0; }
    .font-kawaii { font-family: 'Fredoka', 'Nunito', sans-serif; }
    .font-kawaii-body { font-family: 'Nunito', sans-serif; }
    .font-luxury { font-family: 'Cormorant Garamond', Georgia, serif; }
    .font-pixel { font-family: 'Silkscreen', monospace; }
    .font-modern { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
    .retro-grid {
      background-image: linear-gradient(to right, rgba(37,99,235,0.14) 1px, transparent 1px),
                        linear-gradient(to bottom, rgba(37,99,235,0.14) 1px, transparent 1px);
      background-size: 32px 32px;
    }
    @keyframes floatUp {
      0% { transform: translate3d(0, 18px, 0) scale(0.85); opacity: 0; }
      20%, 80% { opacity: 0.5; }
      100% { transform: translate3d(18px, -108vh, 0) scale(1.08); opacity: 0; }
    }
    @keyframes twinkle {
      0%, 100% { transform: scale(0.75); opacity: 0.25; }
      50% { transform: scale(1.25); opacity: 0.95; }
    }
    @keyframes driftPetal {
      0% { transform: translate3d(0, -10vh, 0) rotate(0deg); opacity: 0; }
      15%, 85% { opacity: 0.5; }
      100% { transform: translate3d(38px, 108vh, 0) rotate(280deg); opacity: 0; }
    }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
    .anim-float { animation: floatUp var(--d, 12s) linear var(--dl, 0s) infinite; }
    .anim-twinkle { animation: twinkle var(--d, 3.5s) ease-in-out var(--dl, 0s) infinite; }
    .anim-petal { animation: driftPetal var(--d, 14s) linear var(--dl, 0s) infinite; }
    .anim-bob { animation: bob 2.8s ease-in-out infinite; }
  </style>
</head>
<body class="font-modern">
  <div id="root" class="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-5"></div>
  <script>
    const BAKED = ${escapeJsonForScript(bakedConfig)};
    const THEMES = {
      kawaii: {
        bg: 'bg-gradient-to-br from-[#FFF4F7] via-[#FFE6EE] to-[#FFF0F6] text-[#4A2533]',
        card: 'bg-white/95 rounded-[28px] border border-[#F8CBD9] shadow-2xl',
        frame: 'rounded-[22px] bg-[#FFF4F7] border border-[#F9D8E2]',
        heading: 'font-kawaii text-[#431F2C]',
        kicker: 'text-[#B8436A]',
        body: 'font-kawaii-body text-[#6D3B4D]',
        yes: 'bg-[#E14D79] hover:bg-[#CC3A66] text-white rounded-full shadow-lg font-semibold',
        no: 'bg-[#FFF0F4] hover:bg-[#FDE2EA] text-[#8A445C] rounded-full border border-[#F2C3D2] font-semibold',
        confetti: ['#E14D79', '#FF8FB1', '#FFD1DC', '#FFB703', '#FFFFFF'],
        fx: 'hearts'
      },
      midnight: {
        bg: 'bg-[#140C1E] text-[#F7ECF2]',
        card: 'bg-[#1F132E]/95 rounded-[26px] border border-[#F25F8B]/30 shadow-2xl',
        frame: 'rounded-[18px] bg-[#2B1B3D] border border-[#F25F8B]/25',
        heading: 'font-luxury text-[#FFF4F8]',
        kicker: 'text-[#F59AB7]',
        body: 'text-[#DEC8D5]',
        yes: 'bg-[#E6497A] hover:bg-[#F25F8B] text-white rounded-full shadow-lg font-semibold',
        no: 'bg-[#2D1D40] text-[#EAD8E4] rounded-full border border-[#F25F8B]/30 font-medium',
        confetti: ['#F25F8B', '#F9C6D6', '#F4C95D', '#C084FC', '#FFFFFF'],
        fx: 'stars'
      },
      retro: {
        bg: 'bg-[#EEF3FF] retro-grid text-[#111827]',
        card: 'bg-white border-[3px] border-[#111827] shadow-[8px_8px_0_0_#1D4ED8]',
        frame: 'bg-[#FFF59D] border-[3px] border-[#111827] shadow-[4px_4px_0_0_#FF3B9A]',
        heading: 'font-pixel text-[#111827]',
        kicker: 'text-[#1D4ED8] font-bold',
        body: 'text-[#283244] font-medium',
        yes: 'bg-[#FF3B9A] text-white border-[3px] border-[#111827] shadow-[4px_4px_0_0_#111827] font-bold',
        no: 'bg-[#C8FF4D] text-[#111827] border-[3px] border-[#111827] shadow-[4px_4px_0_0_#111827] font-bold',
        confetti: ['#FF3B9A', '#1D4ED8', '#C8FF4D', '#FFEB3B', '#111827'],
        fx: 'none'
      },
      minimal: {
        bg: 'bg-gradient-to-b from-[#FAF7F0] to-[#F3EEE2] text-[#2C251C]',
        card: 'bg-[#FFFDF9] rounded-[12px] border border-[#DDD1B8] shadow-xl',
        frame: 'rounded-[8px] bg-[#F7F2E7] border border-[#E6DAC2]',
        heading: 'font-luxury text-[#241E16]',
        kicker: 'text-[#8F6B2D]',
        body: 'text-[#524637]',
        yes: 'bg-[#2C251C] text-[#FAF7F0] rounded-full font-medium',
        no: 'bg-transparent text-[#5F503C] rounded-full border border-[#CBBBA0] font-medium',
        confetti: ['#C59E55', '#E8D5B5', '#2C251C', '#F2E7D3', '#B08943'],
        fx: 'petals'
      },
      bestie: {
        bg: 'bg-gradient-to-br from-[#FFF5B8] via-[#FEFCE8] to-[#D8F0FF] text-[#172554]',
        card: 'bg-white/95 rounded-[26px] border-2 border-[#7DD3FC] shadow-2xl',
        frame: 'rounded-[20px] bg-[#FFFBEB] border border-[#FDE68A]',
        heading: 'font-kawaii text-[#172554]',
        kicker: 'text-[#0369A1]',
        body: 'text-[#334155]',
        yes: 'bg-[#0284C7] text-white rounded-2xl shadow-lg font-semibold',
        no: 'bg-[#FEF3C7] text-[#92400E] rounded-2xl border border-[#FCD34D] font-semibold',
        confetti: ['#0284C7', '#FACC15', '#FB7185', '#34D399', '#FFFFFF'],
        fx: 'party'
      }
    };

    function parseQueryConfig() {
      const p = new URLSearchParams(window.location.search).get('p');
      if (!p) return BAKED;
      try {
        const b64 = p.replace(/-/g, '+').replace(/_/g, '/');
        const json = decodeURIComponent(escape(atob(b64 + '='.repeat((4 - b64.length % 4) % 4))));
        const d = JSON.parse(json);
        return {
          ...BAKED,
          recipientName: d.r ?? BAKED.recipientName,
          senderName: d.s ?? BAKED.senderName,
          question: d.q ?? BAKED.question,
          celebrationTitle: d.ct ?? BAKED.celebrationTitle,
          celebrationNote: d.cn ?? BAKED.celebrationNote,
          yesLabel: d.y ?? BAKED.yesLabel,
          noPhrases: Array.isArray(d.np) && d.np.length ? d.np : BAKED.noPhrases,
          theme: THEMES[d.t] ? d.t : BAKED.theme,
          questionGif: d.qg && /^https?:|^data:image\\//.test(d.qg) ? d.qg : BAKED.questionGif,
          celebrationGif: d.cg && /^https?:|^data:image\\//.test(d.cg) ? d.cg : BAKED.celebrationGif,
          musicType: d.mt ?? BAKED.musicType,
          customAudioUrl: d.au ?? BAKED.customAudioUrl
        };
      } catch {
        return BAKED;
      }
    }

    const cfg = parseQueryConfig();
    const theme = THEMES[cfg.theme] || THEMES.kawaii;
    const root = document.getElementById('root');
    root.className = 'relative min-h-screen w-full overflow-hidden flex items-center justify-center p-5 ' + theme.bg;

    // Ambient backdrop
    const fxLayer = document.createElement('div');
    fxLayer.className = 'pointer-events-none fixed inset-0 overflow-hidden z-0';
    if (theme.fx === 'hearts') {
      for (let i = 0; i < 14; i++) {
        const el = document.createElement('span');
        el.textContent = i % 2 ? '♥' : '♡';
        el.className = 'absolute -bottom-8 text-[#E14D79]/40 anim-float';
        el.style.cssText = 'left:' + (i * 7.2) + '%;font-size:' + (16 + (i % 4) * 7) + 'px;--d:' + (10 + (i % 5) * 2.5) + 's;--dl:' + (i * -1.4) + 's;';
        fxLayer.appendChild(el);
      }
    } else if (theme.fx === 'stars') {
      for (let i = 0; i < 32; i++) {
        const el = document.createElement('span');
        el.className = 'absolute rounded-full bg-[#FCE7F3] anim-twinkle';
        const sz = 2 + (i % 3);
        el.style.cssText = 'left:' + ((i * 29) % 100) + '%;top:' + ((i * 19) % 100) + '%;width:' + sz + 'px;height:' + sz + 'px;--d:' + (2.5 + (i % 4)) + 's;--dl:' + (i * -0.5) + 's;';
        fxLayer.appendChild(el);
      }
    } else if (theme.fx === 'petals') {
      for (let i = 0; i < 12; i++) {
        const el = document.createElement('span');
        el.className = 'absolute -top-6 rounded-full bg-[#D8BC87]/45 anim-petal';
        el.style.cssText = 'left:' + (i * 8.5) + '%;width:10px;height:14px;--d:' + (12 + (i % 4) * 3) + 's;--dl:' + (i * -1.7) + 's;';
        fxLayer.appendChild(el);
      }
    } else if (theme.fx === 'party') {
      const icons = ['🎉', '🎈', '✨', '🎊', '⭐', '💛'];
      for (let i = 0; i < 12; i++) {
        const el = document.createElement('span');
        el.textContent = icons[i % icons.length];
        el.className = 'absolute opacity-70 anim-bob';
        el.style.cssText = 'left:' + ((i * 17 + 4) % 92) + '%;top:' + ((i * 23 + 6) % 90) + '%;font-size:' + (18 + (i % 3) * 6) + 'px;';
        fxLayer.appendChild(el);
      }
    }
    root.appendChild(fxLayer);

    // Simple gentle Web Audio synth
    let audioCtx = null, synthTimer = null, isMuted = cfg.musicType === 'none', started = false;
    function startAudio() {
      if (isMuted || cfg.musicType === 'none') return;
      if (cfg.musicType === 'mp3' && cfg.customAudioUrl) {
        let a = document.getElementById('bg-mp3');
        if (!a) {
          a = document.createElement('audio');
          a.id = 'bg-mp3'; a.src = cfg.customAudioUrl; a.loop = true;
          document.body.appendChild(a);
        }
        a.play().catch(() => {});
        return;
      }
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      if (synthTimer) return;
      const seq = cfg.musicType === 'piano' ? [65,69,72,64,67,71,62,65,69,60,64,67]
                : cfg.musicType === 'lofi' ? [72,76,74,72,69,72,76,79,76,74,71,72]
                : cfg.musicType === 'harp' ? [60,64,67,71,74,79,57,60,64,67,72,76]
                : [76,79,84,79,74,79,83,79,72,76,81,76];
      let step = 0;
      const play = () => {
        if (isMuted || !audioCtx) return;
        const m = seq[step++ % seq.length];
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = cfg.musicType === 'piano' ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(440 * Math.pow(2, (m - 69) / 12), audioCtx.currentTime);
        g.gain.setValueAtTime(0.0001, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.055, audioCtx.currentTime + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.9);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(); o.stop(audioCtx.currentTime + 0.95);
      };
      play();
      synthTimer = setInterval(play, cfg.musicType === 'lofi' ? 420 : 520);
    }
    function stopAudio() {
      if (synthTimer) { clearInterval(synthTimer); synthTimer = null; }
      const a = document.getElementById('bg-mp3');
      if (a) a.pause();
    }

    if (cfg.musicType !== 'none' && cfg.musicType !== 'embed') {
      const mBtn = document.createElement('button');
      mBtn.className = 'fixed bottom-5 right-5 z-50 w-12 h-12 rounded-full bg-white/90 text-slate-800 border border-black/10 shadow-lg flex items-center justify-center text-lg';
      mBtn.setAttribute('aria-label', 'Toggle music');
      mBtn.textContent = isMuted ? '🔇' : '♪';
      mBtn.onclick = () => {
        isMuted = !isMuted;
        mBtn.textContent = isMuted ? '🔇' : '♪';
        if (isMuted) stopAudio(); else startAudio();
      };
      document.body.appendChild(mBtn);
      window.addEventListener('pointerdown', () => {
        if (!started) { started = true; startAudio(); }
      }, { once: true });
    }

    // Proposal card
    const card = document.createElement('main');
    card.className = 'relative z-10 w-full max-w-md p-6 sm:p-8 text-center ' + theme.card;
    root.appendChild(card);

    let attempts = 0, noBtn = null, yesBtn = null;
    function fireConfetti() {
      if (typeof confetti !== 'function') return;
      confetti({ particleCount: 110, spread: 78, origin: { y: 0.6 }, colors: theme.confetti });
      setTimeout(() => confetti({ particleCount: 65, angle: 60, spread: 62, origin: { x: 0, y: 0.65 }, colors: theme.confetti }), 240);
      setTimeout(() => confetti({ particleCount: 65, angle: 120, spread: 62, origin: { x: 1, y: 0.65 }, colors: theme.confetti }), 380);
    }

    function escapeText(s) {
      return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    function renderQuestion() {
      attempts = 0;
      card.innerHTML =
        '<div class="mx-auto w-56 h-56 sm:w-64 sm:h-64 overflow-hidden mb-5 ' + theme.frame + '">' +
          '<img src="' + escapeText(cfg.questionGif) + '" alt="Proposal illustration" referrerpolicy="no-referrer" class="w-full h-full object-cover anim-bob" />' +
        '</div>' +
        (cfg.recipientName ? '<p class="text-sm font-medium mb-1 ' + theme.kicker + '">For ' + escapeText(cfg.recipientName) + '</p>' : '') +
        '<h1 class="text-2xl sm:text-3xl font-semibold leading-tight mb-6 ' + theme.heading + '">' + escapeText(cfg.question) + '</h1>' +
        '<div class="flex flex-wrap items-center justify-center gap-3 min-h-[56px]">' +
          '<button id="yes-btn" class="px-7 py-3 min-h-[46px] transition-transform duration-200 ' + theme.yes + '">' + escapeText(cfg.yesLabel || 'Yes!') + '</button>' +
          '<button id="no-btn" class="px-6 py-3 min-h-[46px] transition-transform duration-150 ' + theme.no + '">' + escapeText(cfg.noPhrases[0] || 'No') + '</button>' +
        '</div>';

      yesBtn = document.getElementById('yes-btn');
      noBtn = document.getElementById('no-btn');

      const dodge = () => {
        attempts++;
        const scale = Math.min(1 + attempts * 0.1, 1.85);
        yesBtn.style.transform = 'scale(' + scale.toFixed(2) + ')';
        const phrase = cfg.noPhrases[attempts % cfg.noPhrases.length] || 'Are you sure?';
        noBtn.textContent = phrase;
        if (noBtn.parentElement !== document.body) {
          document.body.appendChild(noBtn);
          noBtn.style.position = 'fixed';
          noBtn.style.zIndex = '40';
        }
        const rect = noBtn.getBoundingClientRect();
        const yRect = yesBtn.getBoundingClientRect();
        const pad = 20;
        const maxX = Math.max(pad, window.innerWidth - rect.width - pad);
        const maxY = Math.max(pad, window.innerHeight - rect.height - pad - 56);
        let nx = pad, ny = pad;
        for (let i = 0; i < 30; i++) {
          nx = pad + Math.random() * Math.max(10, maxX - pad);
          ny = pad + Math.random() * Math.max(10, maxY - pad);
          const overlap = !(nx + rect.width < yRect.left - 18 || nx > yRect.right + 18 || ny + rect.height < yRect.top - 18 || ny > yRect.bottom + 18);
          if (!overlap) break;
        }
        noBtn.style.left = nx + 'px';
        noBtn.style.top = ny + 'px';
      };

      noBtn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') dodge(); });
      noBtn.addEventListener('click', (e) => { e.preventDefault(); dodge(); });
      yesBtn.addEventListener('click', () => {
        if (noBtn && noBtn.parentElement === document.body) noBtn.remove();
        renderCelebrate();
        fireConfetti();
      });
    }

    function renderCelebrate() {
      const attemptLine = attempts === 0
        ? '0 tries to say no — an instant yes!'
        : 'After ' + attempts + (attempts === 1 ? ' playful attempt' : ' playful attempts') + ' to click No, love still won.';
      card.innerHTML =
        '<div class="mx-auto w-56 h-56 sm:w-64 sm:h-64 overflow-hidden mb-5 ' + theme.frame + '">' +
          '<img src="' + escapeText(cfg.celebrationGif) + '" alt="Celebration illustration" referrerpolicy="no-referrer" class="w-full h-full object-cover anim-bob" />' +
        '</div>' +
        '<h1 class="text-2xl sm:text-3xl font-semibold leading-tight mb-3 ' + theme.heading + '">' + escapeText(cfg.celebrationTitle) + '</h1>' +
        '<p class="text-base leading-relaxed mb-5 ' + theme.body + '">' + escapeText(cfg.celebrationNote) + '</p>' +
        (cfg.senderName ? '<p class="text-sm font-medium mb-4 ' + theme.kicker + '">— ' + escapeText(cfg.senderName) + '</p>' : '') +
        '<p class="text-xs pt-4 border-t border-black/10 mb-5 opacity-80">' + escapeText(attemptLine) + '</p>' +
        '<div class="flex items-center justify-center gap-3">' +
          '<button id="replay-confetti" class="px-5 py-2.5 text-sm ' + theme.yes + '">Replay Confetti</button>' +
          '<button id="replay-card" class="px-5 py-2.5 text-sm ' + theme.no + '">Ask Again</button>' +
        '</div>';
      document.getElementById('replay-confetti').onclick = fireConfetti;
      document.getElementById('replay-card').onclick = renderQuestion;
    }

    renderQuestion();
  </script>
</body>
</html>`;
}

export async function downloadStandaloneHtml(config: ProposalConfig): Promise<void> {
  const html = await generateStandaloneHtml(config);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (config.recipientName || config.relationship || 'proposal')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  a.href = url;
  a.download = `sayyes-${slug || 'card'}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
