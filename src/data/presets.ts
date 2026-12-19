import {
  MediaPreset,
  MusicSource,
  ProposalConfig,
  RelationshipPreset,
  ThemeId,
  ThemeSpec,
} from '../types/proposal';

export const DEFAULT_NO_PHRASES: string[] = [
  'No',
  'Are you sure?',
  'Think again!',
  "Don't break my heart!",
  'Nice try!',
  'Error 404: No not found',
  'Pretty please?',
  'Wrong button!',
  'Give it another thought',
  'Just click Yes already',
];

export const BESTIE_NO_PHRASES: string[] = [
  'No',
  'Seriously?!',
  'Bold choice...',
  'Bestie betrayal!',
  'Nice try!',
  'Error 404: Escape failed',
  'Snacks are included!',
  'You know you want to',
  'Unclickable, sorry',
  'Just hit Yes!',
];

export const MEDIA_PRESETS: MediaPreset[] = [
  {
    id: 'bear-rose',
    label: 'Bear with Rose',
    kind: 'plead',
    url: '/src/assets/images/plead_bear_rose_1797682316917.jpg',
    sourceLabel: 'Illustrated',
    recommendedThemes: ['kawaii', 'minimal'],
  },
  {
    id: 'cat-plead',
    label: 'Pleading Kitten',
    kind: 'plead',
    url: '/src/assets/images/plead_cat_heart_1797682317983.jpg',
    sourceLabel: 'Illustrated',
    recommendedThemes: ['kawaii', 'midnight'],
  },
  {
    id: 'duck-letter',
    label: 'Love Note Duck',
    kind: 'plead',
    url: '/src/assets/images/plead_duck_letter_1797682318250.jpg',
    sourceLabel: 'Illustrated',
    recommendedThemes: ['bestie', 'retro', 'minimal'],
  },
  {
    id: 'giphy-plead-bear',
    label: 'Puppy Eyes Bear GIF',
    kind: 'plead',
    url: 'https://media2.giphy.com/media/v1.Y2lkPTZjMDliOTUycGpicGVnejU5NHc1NHA2d2M3MjN0ems4cHU3b24yMDVuMzAyNHd6YiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/K6WIhJ07gwGkIAQfwN/200w.gif',
    sourceLabel: 'Giphy GIF',
    isAnimatedGif: true,
    recommendedThemes: ['kawaii', 'midnight'],
  },
  {
    id: 'bears-hug',
    label: 'Hugging Bears',
    kind: 'celebrate',
    url: '/src/assets/images/celebrate_bears_hug_1797682318533.jpg',
    sourceLabel: 'Illustrated',
    recommendedThemes: ['kawaii', 'minimal', 'midnight'],
  },
  {
    id: 'cats-dance',
    label: 'Dancing Kittens',
    kind: 'celebrate',
    url: '/src/assets/images/celebrate_cats_dance_1797682319021.jpg',
    sourceLabel: 'Illustrated',
    recommendedThemes: ['kawaii', 'retro'],
  },
  {
    id: 'party-corgi',
    label: 'Party Corgi',
    kind: 'celebrate',
    url: '/src/assets/images/celebrate_party_bestie_1797682319097.jpg',
    sourceLabel: 'Illustrated',
    recommendedThemes: ['bestie', 'retro'],
  },
  {
    id: 'giphy-happy-cat',
    label: 'Happy Dance Cat GIF',
    kind: 'celebrate',
    url: 'https://media.giphy.com/media/8pYMOn1sEb43EloTf8/giphy.gif',
    sourceLabel: 'Giphy GIF',
    isAnimatedGif: true,
    recommendedThemes: ['kawaii', 'bestie'],
  },
];

export const QUESTION_MEDIA_PRESETS = MEDIA_PRESETS.filter((m) => m.kind === 'plead');
export const CELEBRATE_MEDIA_PRESETS = MEDIA_PRESETS.filter((m) => m.kind === 'celebrate');

export const THEMES: Record<ThemeId, ThemeSpec> = {
  kawaii: {
    id: 'kawaii',
    name: 'Cute Pink',
    tagline: 'Soft blush pastels, floating hearts & bubbly type',
    previewSwatches: ['#FFF0F4', '#FFFFFF', '#E14D79'],
    isDark: false,
    displayFontClass: 'font-[var(--font-kawaii)]',
    bodyFontClass: 'font-[var(--font-kawaii-body)]',
    pageBgClass: 'bg-gradient-to-br from-[#FFF4F7] via-[#FFE6EE] to-[#FFF0F6] text-[#4A2533]',
    cardClass:
      'bg-white/95 rounded-[28px] border border-[#F8CBD9] shadow-[0_24px_60px_-20px_rgba(225,77,121,0.28)]',
    mediaFrameClass: 'rounded-[22px] bg-[#FFF4F7] border border-[#F9D8E2]',
    kickerClass: 'text-[#B8436A] text-sm font-semibold tracking-wide',
    headingClass: 'text-[#431F2C] font-semibold tracking-tight',
    bodyTextClass: 'text-[#6D3B4D]',
    mutedTextClass: 'text-[#9B6378]',
    yesBtnClass:
      'bg-[#E14D79] hover:bg-[#CC3A66] text-white font-semibold rounded-full shadow-[0_10px_24px_-8px_rgba(225,77,121,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E14D79] focus-visible:ring-offset-2',
    noBtnClass:
      'bg-[#FFF0F4] hover:bg-[#FDE2EA] text-[#8A445C] font-semibold rounded-full border border-[#F2C3D2] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E14D79]/50',
    accentTextClass: 'text-[#C83765]',
    floatingBtnClass:
      'bg-white/90 text-[#B8436A] border border-[#F3C6D4] shadow-md hover:bg-white',
    confettiColors: ['#E14D79', '#FF8FB1', '#FFD1DC', '#FFB703', '#FFFFFF'],
    dividerClass: 'border-[#F7D7E1]',
    cornerNoteClass: 'text-[#8C5569]/80 hover:text-[#B8436A]',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Romance',
    tagline: 'Velvet plum night, rose glow & twinkling stars',
    previewSwatches: ['#140C1E', '#221433', '#F25F8B'],
    isDark: true,
    displayFontClass: 'font-[var(--font-serif-luxury)]',
    bodyFontClass: 'font-[var(--font-sans)]',
    pageBgClass:
      'bg-[radial-gradient(circle_at_25%_15%,#2D1840_0%,#140C1E_58%,#0D0714_100%)] text-[#F7ECF2]',
    cardClass:
      'bg-[#1F132E]/92 backdrop-blur-md rounded-[26px] border border-[#F25F8B]/28 shadow-[0_26px_70px_-18px_rgba(242,95,139,0.32)]',
    mediaFrameClass:
      'rounded-[18px] bg-[#2B1B3D] border border-[#F25F8B]/25 shadow-[0_0_28px_-10px_rgba(242,95,139,0.38)]',
    kickerClass: 'text-[#F59AB7] text-xs font-medium tracking-[0.14em]',
    headingClass: 'text-[#FFF4F8] font-semibold tracking-normal',
    bodyTextClass: 'text-[#DEC8D5]',
    mutedTextClass: 'text-[#B89BB0]',
    yesBtnClass:
      'bg-[#E6497A] hover:bg-[#F25F8B] text-white font-semibold rounded-full shadow-[0_0_28px_-6px_rgba(242,95,139,0.72)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F79AB7] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F132E]',
    noBtnClass:
      'bg-[#2D1D40] hover:bg-[#3A2552] text-[#EAD8E4] font-medium rounded-full border border-[#F25F8B]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59AB7]/50',
    accentTextClass: 'text-[#F787AA]',
    floatingBtnClass:
      'bg-[#2A193D]/90 text-[#F8B6CB] border border-[#F25F8B]/35 shadow-lg hover:bg-[#372150]',
    confettiColors: ['#F25F8B', '#F9C6D6', '#F4C95D', '#C084FC', '#FFFFFF'],
    dividerClass: 'border-[#F25F8B]/18',
    cornerNoteClass: 'text-[#C6A8BE]/75 hover:text-[#F8B6CB]',
  },
  retro: {
    id: 'retro',
    name: 'Playful Y2K',
    tagline: 'Pixel-crisp frames, pop cobalt & arcade buttons',
    previewSwatches: ['#E7EEFF', '#FFFFFF', '#FF3B9A'],
    isDark: false,
    displayFontClass: 'font-[var(--font-pixel)]',
    bodyFontClass: 'font-[var(--font-sans)]',
    pageBgClass: 'bg-[#EEF3FF] retro-grid-bg text-[#111827]',
    cardClass:
      'bg-white rounded-none border-[3px] border-[#111827] shadow-[8px_8px_0_0_#1D4ED8]',
    mediaFrameClass:
      'rounded-none bg-[#FFF59D] border-[3px] border-[#111827] shadow-[4px_4px_0_0_#FF3B9A]',
    kickerClass: 'text-[#1D4ED8] text-xs font-bold tracking-[0.08em]',
    headingClass: 'text-[#111827] leading-snug tracking-tight',
    bodyTextClass: 'text-[#283244] font-medium',
    mutedTextClass: 'text-[#4B5563]',
    yesBtnClass:
      'bg-[#FF3B9A] hover:bg-[#E62884] text-white font-bold rounded-none border-[3px] border-[#111827] shadow-[4px_4px_0_0_#111827] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2',
    noBtnClass:
      'bg-[#C8FF4D] hover:bg-[#B8F236] text-[#111827] font-bold rounded-none border-[3px] border-[#111827] shadow-[4px_4px_0_0_#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827]',
    accentTextClass: 'text-[#D61E79]',
    floatingBtnClass:
      'bg-[#FFEB3B] text-[#111827] border-[3px] border-[#111827] shadow-[3px_3px_0_0_#111827] hover:bg-[#FFE11A]',
    confettiColors: ['#FF3B9A', '#1D4ED8', '#C8FF4D', '#FFEB3B', '#111827'],
    dividerClass: 'border-[#111827]/15',
    cornerNoteClass: 'text-[#1D4ED8]/85 hover:text-[#111827]',
  },
  minimal: {
    id: 'minimal',
    name: 'Minimalist Elegant',
    tagline: 'Ivory linen, serif typography & soft gold petals',
    previewSwatches: ['#FAF7F0', '#FFFFFF', '#A9813C'],
    isDark: false,
    displayFontClass: 'font-[var(--font-serif-luxury)]',
    bodyFontClass: 'font-[var(--font-sans)]',
    pageBgClass: 'bg-gradient-to-b from-[#FAF7F0] to-[#F3EEE2] text-[#2C251C]',
    cardClass:
      'bg-[#FFFDF9] rounded-[12px] border border-[#DDD1B8] shadow-[0_20px_50px_-28px_rgba(68,52,24,0.22)]',
    mediaFrameClass: 'rounded-[8px] bg-[#F7F2E7] border border-[#E6DAC2]',
    kickerClass: 'text-[#8F6B2D] text-xs font-medium tracking-[0.14em]',
    headingClass: 'text-[#241E16] font-semibold tracking-tight',
    bodyTextClass: 'text-[#524637]',
    mutedTextClass: 'text-[#7C6D59]',
    yesBtnClass:
      'bg-[#2C251C] hover:bg-[#3F3528] text-[#FAF7F0] font-medium rounded-full border border-[#2C251C] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9813C] focus-visible:ring-offset-2',
    noBtnClass:
      'bg-transparent hover:bg-[#F3ECE0] text-[#5F503C] font-medium rounded-full border border-[#CBBBA0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9813C]/60',
    accentTextClass: 'text-[#8B672A]',
    floatingBtnClass:
      'bg-[#FFFDF9]/95 text-[#6D5224] border border-[#D8C8AA] shadow-sm hover:bg-white',
    confettiColors: ['#C59E55', '#E8D5B5', '#2C251C', '#F2E7D3', '#B08943'],
    dividerClass: 'border-[#E6DAC2]',
    cornerNoteClass: 'text-[#7C6D59]/80 hover:text-[#2C251C]',
  },
  bestie: {
    id: 'bestie',
    name: 'Bestie Vibe',
    tagline: 'Sunny yellow, sky blue & upbeat party energy',
    previewSwatches: ['#FFF7CC', '#E0F2FE', '#0284C7'],
    isDark: false,
    displayFontClass: 'font-[var(--font-kawaii)]',
    bodyFontClass: 'font-[var(--font-sans)]',
    pageBgClass:
      'bg-gradient-to-br from-[#FFF5B8] via-[#FEFCE8] to-[#D8F0FF] text-[#172554]',
    cardClass:
      'bg-white/95 rounded-[26px] border-2 border-[#7DD3FC] shadow-[0_22px_52px_-20px_rgba(2,132,199,0.28)]',
    mediaFrameClass: 'rounded-[20px] bg-[#FFFBEB] border border-[#FDE68A]',
    kickerClass: 'text-[#0369A1] text-sm font-semibold tracking-wide',
    headingClass: 'text-[#172554] font-semibold tracking-tight',
    bodyTextClass: 'text-[#334155]',
    mutedTextClass: 'text-[#526581]',
    yesBtnClass:
      'bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold rounded-2xl shadow-[0_10px_22px_-8px_rgba(2,132,199,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2',
    noBtnClass:
      'bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] font-semibold rounded-2xl border border-[#FCD34D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]/60',
    accentTextClass: 'text-[#0369A1]',
    floatingBtnClass:
      'bg-white/95 text-[#0369A1] border border-[#7DD3FC] shadow-md hover:bg-[#F0F9FF]',
    confettiColors: ['#0284C7', '#FACC15', '#FB7185', '#34D399', '#FFFFFF'],
    dividerClass: 'border-[#BAE6FD]',
    cornerNoteClass: 'text-[#0369A1]/80 hover:text-[#172554]',
  },
  crystal3d: {
    id: 'crystal3d',
    name: 'Rose Crystal 3D',
    tagline: 'Orbiting 3D sculpted hearts & brushed gold stardust',
    is3D: true,
    previewSwatches: ['#180B1F', '#F472B6', '#F8D486'],
    isDark: true,
    displayFontClass: 'font-[var(--font-serif-luxury)]',
    bodyFontClass: 'font-[var(--font-sans)]',
    pageBgClass: 'bg-[#160A1C] text-[#FDF2F8]',
    cardClass:
      'bg-[#1D0F26]/[0.86] rounded-[26px] border border-[#F9A8D4]/30 shadow-[0_32px_90px_-20px_rgba(244,114,182,0.45)]',
    mediaFrameClass:
      'rounded-[18px] bg-[#291536] border border-[#F9A8D4]/25 shadow-[0_0_26px_-10px_rgba(244,114,182,0.42)]',
    kickerClass: 'text-[#F9A8D4] text-xs font-medium tracking-[0.14em]',
    headingClass: 'text-[#FFF5FA] font-semibold tracking-normal',
    bodyTextClass: 'text-[#E7CEE0]',
    mutedTextClass: 'text-[#C6A2BD]',
    yesBtnClass:
      'bg-[#EC4899] hover:bg-[#F472B6] text-white font-semibold rounded-full shadow-[0_12px_28px_-8px_rgba(236,72,153,0.7)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F9A8D4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1D0F26]',
    noBtnClass:
      'bg-[#2D1A3B] hover:bg-[#3A224B] text-[#F1DCEB] font-medium rounded-full border border-[#F9A8D4]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F9A8D4]/50',
    accentTextClass: 'text-[#F9A8D4]',
    floatingBtnClass:
      'bg-[#271535] text-[#FBCFE8] border border-[#F9A8D4]/35 shadow-lg hover:bg-[#361D47]',
    confettiColors: ['#F472B6', '#F9DF9F', '#FBCFE8', '#C084FC', '#FFFFFF'],
    dividerClass: 'border-[#F9A8D4]/20',
    cornerNoteClass: 'text-[#D6B0CC]/80 hover:text-[#FBCFE8]',
  },
  sunset3d: {
    id: 'sunset3d',
    name: 'Sunset Ribbons 3D',
    tagline: 'Interactive 3D satin ribbons & warm floating lanterns',
    is3D: true,
    previewSwatches: ['#2C1A35', '#FB923C', '#FDE68A'],
    isDark: true,
    displayFontClass: 'font-[var(--font-kawaii)]',
    bodyFontClass: 'font-[var(--font-sans)]',
    pageBgClass: 'bg-[#281730] text-[#FFF7ED]',
    cardClass:
      'bg-[#2A1931]/[0.86] rounded-[28px] border border-[#FDBA74]/30 shadow-[0_32px_90px_-20px_rgba(251,146,60,0.42)]',
    mediaFrameClass:
      'rounded-[20px] bg-[#3B2340] border border-[#FDBA74]/25 shadow-[0_0_24px_-10px_rgba(251,146,60,0.38)]',
    kickerClass: 'text-[#FDBA74] text-xs font-semibold tracking-[0.12em]',
    headingClass: 'text-[#FFF7ED] font-semibold tracking-tight',
    bodyTextClass: 'text-[#F2DAC4]',
    mutedTextClass: 'text-[#CFA990]',
    yesBtnClass:
      'bg-[#F97316] hover:bg-[#FB923C] text-white font-semibold rounded-full shadow-[0_12px_28px_-8px_rgba(249,115,22,0.72)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2A1931]',
    noBtnClass:
      'bg-[#3F2644] hover:bg-[#4E2F54] text-[#FCE7D2] font-medium rounded-full border border-[#FDBA74]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDBA74]/50',
    accentTextClass: 'text-[#FDBA74]',
    floatingBtnClass:
      'bg-[#3A223F] text-[#FED7AA] border border-[#FDBA74]/35 shadow-lg hover:bg-[#4A2C50]',
    confettiColors: ['#FB923C', '#FDE68A', '#F472B6', '#FDA4AF', '#FFFFFF'],
    dividerClass: 'border-[#FDBA74]/20',
    cornerNoteClass: 'text-[#E1BA9F]/80 hover:text-[#FED7AA]',
  },
  arcade3d: {
    id: 'arcade3d',
    name: 'Cosmic Arcade 3D',
    tagline: 'Neon horizon grid with tumbling 3D prism satellites',
    is3D: true,
    previewSwatches: ['#0B1330', '#22D3EE', '#F43F5E'],
    isDark: true,
    displayFontClass: 'font-[var(--font-pixel)]',
    bodyFontClass: 'font-[var(--font-sans)]',
    pageBgClass: 'bg-[#0C1330] text-[#EFF6FF]',
    cardClass:
      'bg-[#101A3D]/[0.90] rounded-none border-[3px] border-[#38BDF8] shadow-[8px_8px_0_0_#F43F5E]',
    mediaFrameClass:
      'rounded-none bg-[#172452] border-[2px] border-[#22D3EE] shadow-[4px_4px_0_0_#FACC15]',
    kickerClass: 'text-[#67E8F9] text-xs font-bold tracking-[0.08em]',
    headingClass: 'text-[#F8FAFC] leading-snug tracking-tight',
    bodyTextClass: 'text-[#CBD5E1]',
    mutedTextClass: 'text-[#94A3B8]',
    yesBtnClass:
      'bg-[#F43F5E] hover:bg-[#FB7185] text-white font-bold rounded-none border-[2px] border-[#FFFFFF] shadow-[4px_4px_0_0_#22D3EE] active:translate-x-[2px] active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]',
    noBtnClass:
      'bg-[#1E293B] hover:bg-[#334155] text-[#E2E8F0] font-bold rounded-none border-[2px] border-[#38BDF8] shadow-[4px_4px_0_0_#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]',
    accentTextClass: 'text-[#67E8F9]',
    floatingBtnClass:
      'bg-[#15224D] text-[#67E8F9] border-[2px] border-[#38BDF8] shadow-lg hover:bg-[#1E2F66]',
    confettiColors: ['#22D3EE', '#F43F5E', '#FACC15', '#A78BFA', '#FFFFFF'],
    dividerClass: 'border-[#38BDF8]/25',
    cornerNoteClass: 'text-[#7DD3FC]/80 hover:text-white',
  },
};

export const CLASSIC_THEME_LIST: ThemeSpec[] = [
  THEMES.kawaii,
  THEMES.midnight,
  THEMES.retro,
  THEMES.minimal,
  THEMES.bestie,
];

export const THREE_D_THEME_LIST: ThemeSpec[] = [
  THEMES.crystal3d,
  THEMES.sunset3d,
  THEMES.arcade3d,
];

export const THEME_LIST: ThemeSpec[] = [...CLASSIC_THEME_LIST, ...THREE_D_THEME_LIST];

export const RELATIONSHIP_PRESETS: RelationshipPreset[] = [
  {
    id: 'valentine',
    label: 'Valentine',
    question: 'Will you be my Valentine?',
    celebrationTitle: 'Best decision ever!',
    celebrationNote:
      'I already saved the sweetest spot on my calendar for us. Get ready for laughs, dessert, and a seriously good time.',
    suggestedTheme: 'kawaii',
    suggestedQuestionMedia: QUESTION_MEDIA_PRESETS[0].url,
    suggestedCelebrateMedia: CELEBRATE_MEDIA_PRESETS[0].url,
    suggestedMusic: 'musicbox',
  },
  {
    id: 'girlfriend',
    label: 'Girlfriend',
    question: 'Will you be my girlfriend?',
    celebrationTitle: 'Officially my favorite person!',
    celebrationNote:
      "You just made my whole week, month, and year. I can't wait for all the adventures and quiet coffee dates ahead.",
    suggestedTheme: 'kawaii',
    suggestedQuestionMedia: QUESTION_MEDIA_PRESETS[1].url,
    suggestedCelebrateMedia: CELEBRATE_MEDIA_PRESETS[0].url,
    suggestedMusic: 'piano',
  },
  {
    id: 'boyfriend',
    label: 'Boyfriend',
    question: 'Will you be my boyfriend?',
    celebrationTitle: 'It is official!',
    celebrationNote:
      'No take-backs allowed! Here is to road trips, late-night snacks, and being completely unstoppable together.',
    suggestedTheme: 'midnight',
    suggestedQuestionMedia: QUESTION_MEDIA_PRESETS[0].url,
    suggestedCelebrateMedia: CELEBRATE_MEDIA_PRESETS[1].url,
    suggestedMusic: 'lofi',
  },
  {
    id: 'bestie',
    label: 'Best Friend',
    question: 'Will you be my official bestie forever?',
    celebrationTitle: 'Chaos partnership confirmed!',
    celebrationNote:
      'Grab the iced coffee and clear your weekend. Our hangout schedule is officially locked in forever.',
    suggestedTheme: 'bestie',
    suggestedQuestionMedia: QUESTION_MEDIA_PRESETS[2].url,
    suggestedCelebrateMedia: CELEBRATE_MEDIA_PRESETS[2].url,
    suggestedMusic: 'lofi',
  },
  {
    id: 'wife',
    label: 'Wife',
    question: 'Will you marry me and be my wife?',
    celebrationTitle: 'Forever starts right now!',
    celebrationNote:
      'Every chapter led straight to this moment. Thank you for making life brighter, kinder, and infinitely warmer.',
    suggestedTheme: 'minimal',
    suggestedQuestionMedia: QUESTION_MEDIA_PRESETS[0].url,
    suggestedCelebrateMedia: CELEBRATE_MEDIA_PRESETS[0].url,
    suggestedMusic: 'harp',
  },
  {
    id: 'husband',
    label: 'Husband',
    question: 'Will you marry me and be my husband?',
    celebrationTitle: 'Forever & always!',
    celebrationNote:
      'I cannot wait to build a home, trade bad jokes, and grow wonderfully old together with you.',
    suggestedTheme: 'minimal',
    suggestedQuestionMedia: QUESTION_MEDIA_PRESETS[2].url,
    suggestedCelebrateMedia: CELEBRATE_MEDIA_PRESETS[0].url,
    suggestedMusic: 'piano',
  },
  {
    id: 'custom',
    label: 'Custom',
    question: 'Want to go on a dinner date this Friday?',
    celebrationTitle: 'Yay! It is a date!',
    celebrationNote: 'Pick your favorite craving and I will handle the rest.',
    suggestedTheme: 'retro',
    suggestedQuestionMedia: QUESTION_MEDIA_PRESETS[2].url,
    suggestedCelebrateMedia: CELEBRATE_MEDIA_PRESETS[1].url,
    suggestedMusic: 'lofi',
  },
];

export const MUSIC_OPTIONS: Array<{
  id: MusicSource;
  label: string;
  description: string;
  kind: 'synth' | 'external' | 'off';
}> = [
  {
    id: 'musicbox',
    label: 'Cute Music Box',
    description: 'Delicate celesta lullaby tones',
    kind: 'synth',
  },
  {
    id: 'piano',
    label: 'Romantic Piano',
    description: 'Warm, slow soft-chord arpeggios',
    kind: 'synth',
  },
  {
    id: 'lofi',
    label: 'Upbeat Lo-Fi Chime',
    description: 'Cozy playful bounce & soft bells',
    kind: 'synth',
  },
  {
    id: 'harp',
    label: 'Dreamy Harp',
    description: 'Gentle sunlit pentatonic plucks',
    kind: 'synth',
  },
  {
    id: 'mp3',
    label: 'Direct MP3 URL',
    description: 'Paste a direct .mp3 / .ogg audio link',
    kind: 'external',
  },
  {
    id: 'embed',
    label: 'YouTube / Spotify',
    description: 'Attach a track or playlist link',
    kind: 'external',
  },
  {
    id: 'none',
    label: 'No Music',
    description: 'Silent card experience',
    kind: 'off',
  },
];

export const DEFAULT_CONFIG: ProposalConfig = {
  recipientName: 'Maya',
  senderName: 'Sam',
  relationship: 'valentine',
  question: 'Will you be my Valentine?',
  celebrationTitle: 'Best decision ever!',
  celebrationNote:
    'I already saved the sweetest spot on my calendar for us. Get ready for laughs, dessert, and a seriously good time.',
  yesLabel: 'Yes!',
  noPhrases: DEFAULT_NO_PHRASES,
  theme: 'kawaii',
  questionGif: QUESTION_MEDIA_PRESETS[0].url,
  celebrationGif: CELEBRATE_MEDIA_PRESETS[0].url,
  musicType: 'musicbox',
  customAudioUrl: '',
};
