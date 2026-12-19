import { ProposalConfig } from '../types/proposal';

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
      kawaii: { bg: 'bg-gradient-to-br from-[#FFF4F7] via-[#FFE6EE] to-[#FFF0F6] text-[#4A2533]', card: 'bg-white/95 rounded-[28px] border border-[#F8CBD9] shadow-2xl', frame: 'rounded-[22px] bg-[#FFF4F7] border border-[#F9D8E2]', heading: 'font-kawaii text-[#431F2C]', kicker: 'text-[#B8436A]', body: 'font-kawaii-body text-[#6D3B4D]', yes: 'bg-[#E14D79] hover:bg-[#CC3A66] text-white rounded-full shadow-lg font-semibold', no: 'bg-[#FFF0F4] hover:bg-[#FDE2EA] text-[#8A445C] rounded-full border border-[#F2C3D2] font-semibold', confetti: ['#E14D79', '#FF8FB1', '#FFD1DC', '#FFB703', '#FFFFFF'], fx: 'hearts', tilt: false },
      midnight: { bg: 'bg-[#140C1E] text-[#F7ECF2]', card: 'bg-[#1F132E]/95 rounded-[26px] border border-[#F25F8B]/30 shadow-2xl', frame: 'rounded-[18px] bg-[#2B1B3D] border border-[#F25F8B]/25', heading: 'font-luxury text-[#FFF4F8]', kicker: 'text-[#F59AB7]', body: 'text-[#DEC8D5]', yes: 'bg-[#E6497A] hover:bg-[#F25F8B] text-white rounded-full shadow-lg font-semibold', no: 'bg-[#2D1D40] text-[#EAD8E4] rounded-full border border-[#F25F8B]/30 font-medium', confetti: ['#F25F8B', '#F9C6D6', '#F4C95D', '#C084FC', '#FFFFFF'], fx: 'stars', tilt: false },
      retro: { bg: 'bg-[#EEF3FF] retro-grid text-[#111827]', card: 'bg-white border-[3px] border-[#111827] shadow-[8px_8px_0_0_#1D4ED8]', frame: 'bg-[#FFF59D] border-[3px] border-[#111827] shadow-[4px_4px_0_0_#FF3B9A]', heading: 'font-pixel text-[#111827]', kicker: 'text-[#1D4ED8] font-bold', body: 'text-[#283244] font-medium', yes: 'bg-[#FF3B9A] text-white border-[3px] border-[#111827] shadow-[4px_4px_0_0_#111827] font-bold', no: 'bg-[#C8FF4D] text-[#111827] border-[3px] border-[#111827] shadow-[4px_4px_0_0_#111827] font-bold', confetti: ['#FF3B9A', '#1D4ED8', '#C8FF4D', '#FFEB3B', '#111827'], fx: 'none', tilt: false },
      minimal: { bg: 'bg-gradient-to-b from-[#FAF7F0] to-[#F3EEE2] text-[#2C251C]', card: 'bg-[#FFFDF9] rounded-[12px] border border-[#DDD1B8] shadow-xl', frame: 'rounded-[8px] bg-[#F7F2E7] border border-[#E6DAC2]', heading: 'font-luxury text-[#241E16]', kicker: 'text-[#8F6B2D]', body: 'text-[#524637]', yes: 'bg-[#2C251C] text-[#FAF7F0] rounded-full font-medium', no: 'bg-transparent text-[#5F503C] rounded-full border border-[#CBBBA0] font-medium', confetti: ['#C59E55', '#E8D5B5', '#2C251C', '#F2E7D3', '#B08943'], fx: 'petals', tilt: false },
      bestie: { bg: 'bg-gradient-to-br from-[#FFF5B8] via-[#FEFCE8] to-[#D8F0FF] text-[#172554]', card: 'bg-white/95 rounded-[26px] border-2 border-[#7DD3FC] shadow-2xl', frame: 'rounded-[20px] bg-[#FFFBEB] border border-[#FDE68A]', heading: 'font-kawaii text-[#172554]', kicker: 'text-[#0369A1]', body: 'text-[#334155]', yes: 'bg-[#0284C7] text-white rounded-2xl shadow-lg font-semibold', no: 'bg-[#FEF3C7] text-[#92400E] rounded-2xl border border-[#FCD34D] font-semibold', confetti: ['#0284C7', '#FACC15', '#FB7185', '#34D399', '#FFFFFF'], fx: 'party', tilt: false },
      crystal3d: { bg: 'bg-[radial-gradient(circle_at_20%_20%,#3B143D_0%,#160A1C_60%)] text-[#FDF2F8]', card: 'bg-[#1D0F26]/90 rounded-[26px] border border-[#F9A8D4]/30 shadow-2xl', frame: 'rounded-[18px] bg-[#291536] border border-[#F9A8D4]/25', heading: 'font-luxury text-[#FFF5FA]', kicker: 'text-[#F9A8D4]', body: 'text-[#E7CEE0]', yes: 'bg-[#EC4899] text-white rounded-full font-semibold shadow-lg', no: 'bg-[#2D1A3B] text-[#F1DCEB] rounded-full border border-[#F9A8D4]/30 font-medium', confetti: ['#F472B6', '#F9DF9F', '#FBCFE8', '#C084FC', '#FFFFFF'], fx: 'stars', tilt: true },
      sunset3d: { bg: 'bg-[radial-gradient(circle_at_75%_25%,#7C2D12_0%,#281730_65%)] text-[#FFF7ED]', card: 'bg-[#2A1931]/90 rounded-[28px] border border-[#FDBA74]/30 shadow-2xl', frame: 'rounded-[20px] bg-[#3B2340] border border-[#FDBA74]/25', heading: 'font-kawaii text-[#FFF7ED]', kicker: 'text-[#FDBA74]', body: 'text-[#F2DAC4]', yes: 'bg-[#F97316] text-white rounded-full font-semibold shadow-lg', no: 'bg-[#3F2644] text-[#FCE7D2] rounded-full border border-[#FDBA74]/30 font-medium', confetti: ['#FB923C', '#FDE68A', '#F472B6', '#FDA4AF', '#FFFFFF'], fx: 'petals', tilt: true },
      arcade3d: { bg: 'bg-[#0C1330] text-[#EFF6FF]', card: 'bg-[#101A3D]/95 border-[3px] border-[#38BDF8] shadow-[8px_8px_0_0_#F43F5E]', frame: 'bg-[#172452] border-[2px] border-[#22D3EE]', heading: 'font-pixel text-[#F8FAFC]', kicker: 'text-[#67E8F9]', body: 'text-[#CBD5E1]', yes: 'bg-[#F43F5E] text-white border-[2px] border-white font-bold', no: 'bg-[#1E293B] text-[#E2E8F0] border-[2px] border-[#38BDF8] font-bold', confetti: ['#22D3EE', '#F43F5E', '#FACC15', '#A78BFA', '#FFFFFF'], fx: 'stars', tilt: true }
    };
    const CONFIRM_STEPS = [
      { k: 'Whoa, you caught it!', t: 'Are you sure?', b: 'Thirty heroic dodges later, you finally pinned down the button. Really sure?', y: 'Actually, Yes!', c: 'Yes, I am sure' },
      { k: 'Double-check', t: 'Confirm your pick', b: 'Just verifying before we break the news to the mascot.', y: 'Switch to Yes', c: 'Confirm "No"' },
      { k: 'Hold on', t: 'Think of the perks', b: 'Side effects of saying no may include missing great laughs and snacks.', y: 'Save the perks (Yes)', c: 'Still want "No"' },
      { k: 'Honesty check', t: 'Final gut feeling?', b: 'Zero overthinking — are you really rejecting this masterpiece?', y: 'Caught me — Yes!', c: 'Triple-confirm "No"' },
      { k: 'Plot twist', t: 'Read the fine print', b: 'Clicking below says "No" to ever saying no to: ' + BAKED.question, y: 'Okay fine, Yes!', c: 'Agree to fine print' },
      { k: 'Double negative!', t: 'Wait — that means Yes!', b: 'So back to the real question: ' + BAKED.question, y: 'Yes!!', c: 'No... wait, Yes!', both: true }
    ];

    const cfg = BAKED;
    const theme = THEMES[cfg.theme] || THEMES.kawaii;
    const root = document.getElementById('root');
    root.className = 'relative min-h-screen w-full overflow-hidden flex items-center justify-center p-5 ' + theme.bg;
    const card = document.createElement('main');
    card.className = 'relative z-10 w-full max-w-md p-6 sm:p-8 text-center transition-transform duration-150 ' + theme.card;
    root.appendChild(card);

    if (theme.tilt) {
      window.addEventListener('pointermove', (e) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        card.style.transform = 'perspective(1000px) rotateX(' + (-ny * 4).toFixed(2) + 'deg) rotateY(' + (nx * 5).toFixed(2) + 'deg)';
      });
    }

    let attempts = 0, noBtn = null, yesBtn = null;
    const escapeText = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const fireConfetti = () => {
      if (typeof confetti !== 'function') return;
      confetti({ particleCount: 110, spread: 78, origin: { y: 0.6 }, colors: theme.confetti });
    };

    function renderConfirm(idx) {
      const step = CONFIRM_STEPS[idx];
      card.innerHTML =
        '<div class="mx-auto w-44 h-44 overflow-hidden mb-5 ' + theme.frame + '"><img src="' + escapeText(cfg.questionGif) + '" alt="" referrerpolicy="no-referrer" class="w-full h-full object-cover anim-bob" /></div>' +
        '<p class="text-xs font-semibold mb-1 ' + theme.kicker + '">' + escapeText(step.k) + '</p>' +
        '<h1 class="text-2xl font-semibold mb-3 ' + theme.heading + '">' + escapeText(step.t) + '</h1>' +
        '<p class="text-sm leading-relaxed mb-6 ' + theme.body + '">' + escapeText(step.b) + '</p>' +
        '<div class="flex flex-col sm:flex-row justify-center gap-3">' +
          '<button id="c-yes" class="px-6 py-3 min-h-[46px] ' + theme.yes + '">' + escapeText(step.y) + '</button>' +
          '<button id="c-next" class="px-5 py-3 min-h-[46px] ' + (step.both ? theme.yes : theme.no) + '">' + escapeText(step.c) + '</button>' +
        '</div>';
      document.getElementById('c-yes').onclick = () => { renderCelebrate(); fireConfetti(); };
      document.getElementById('c-next').onclick = () => {
        if (step.both || idx >= CONFIRM_STEPS.length - 1) { renderCelebrate(); fireConfetti(); }
        else renderConfirm(idx + 1);
      };
    }

    function renderQuestion() {
      attempts = 0;
      card.innerHTML =
        '<div class="mx-auto w-56 h-56 overflow-hidden mb-5 ' + theme.frame + '"><img src="' + escapeText(cfg.questionGif) + '" alt="" referrerpolicy="no-referrer" class="w-full h-full object-cover anim-bob" /></div>' +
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
        if (attempts >= 30) {
          if (noBtn.parentElement === document.body) card.querySelector('div.flex').appendChild(noBtn);
          noBtn.style.position = ''; noBtn.style.left = ''; noBtn.style.top = '';
          noBtn.textContent = 'Fine... No';
          return;
        }
        yesBtn.style.transform = 'scale(' + Math.min(1 + Math.min(attempts, 12) * 0.065, 1.78).toFixed(2) + ')';
        noBtn.textContent = cfg.noPhrases[attempts % cfg.noPhrases.length] || 'Are you sure?';
        if (noBtn.parentElement !== document.body) { document.body.appendChild(noBtn); noBtn.style.position = 'fixed'; noBtn.style.zIndex = '40'; }
        const r = noBtn.getBoundingClientRect();
        noBtn.style.left = (20 + Math.random() * Math.max(10, window.innerWidth - r.width - 40)) + 'px';
        noBtn.style.top = (24 + Math.random() * Math.max(10, window.innerHeight - r.height - 90)) + 'px';
      };
      noBtn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && attempts < 30) dodge(); });
      noBtn.addEventListener('click', (e) => { e.preventDefault(); if (attempts >= 30) renderConfirm(0); else dodge(); });
      yesBtn.addEventListener('click', () => { if (noBtn.parentElement === document.body) noBtn.remove(); renderCelebrate(); fireConfetti(); });
    }

    function renderCelebrate() {
      card.innerHTML =
        '<div class="mx-auto w-56 h-56 overflow-hidden mb-5 ' + theme.frame + '"><img src="' + escapeText(cfg.celebrationGif) + '" alt="" referrerpolicy="no-referrer" class="w-full h-full object-cover anim-bob" /></div>' +
        '<h1 class="text-2xl sm:text-3xl font-semibold leading-tight mb-3 ' + theme.heading + '">' + escapeText(cfg.celebrationTitle) + '</h1>' +
        '<p class="text-base leading-relaxed mb-5 ' + theme.body + '">' + escapeText(cfg.celebrationNote) + '</p>' +
        (cfg.senderName ? '<p class="text-sm font-medium mb-4 ' + theme.kicker + '">— ' + escapeText(cfg.senderName) + '</p>' : '') +
        '<div class="flex justify-center gap-3"><button id="rc" class="px-5 py-2.5 text-sm ' + theme.yes + '">Replay Confetti</button><button id="ra" class="px-5 py-2.5 text-sm ' + theme.no + '">Ask Again</button></div>';
      document.getElementById('rc').onclick = fireConfetti;
      document.getElementById('ra').onclick = renderQuestion;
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
