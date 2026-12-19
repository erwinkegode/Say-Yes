export type ThemeId =
  | 'kawaii'
  | 'midnight'
  | 'retro'
  | 'minimal'
  | 'bestie'
  | 'crystal3d'
  | 'sunset3d'
  | 'arcade3d';

export type RelationshipId =
  | 'valentine'
  | 'girlfriend'
  | 'boyfriend'
  | 'bestie'
  | 'husband'
  | 'wife'
  | 'custom';

export type MusicSource =
  | 'none'
  | 'piano'
  | 'musicbox'
  | 'lofi'
  | 'harp'
  | 'mp3'
  | 'embed';

export interface MediaPreset {
  id: string;
  label: string;
  kind: 'plead' | 'celebrate';
  url: string;
  sourceLabel: string;
  isAnimatedGif?: boolean;
  recommendedThemes?: ThemeId[];
}

export interface RelationshipPreset {
  id: RelationshipId;
  label: string;
  question: string;
  celebrationTitle: string;
  celebrationNote: string;
  suggestedTheme: ThemeId;
  suggestedQuestionMedia: string;
  suggestedCelebrateMedia: string;
  suggestedMusic: MusicSource;
}

export interface ProposalConfig {
  cardId?: string;
  recipientName: string;
  senderName: string;
  relationship: RelationshipId;
  question: string;
  celebrationTitle: string;
  celebrationNote: string;
  yesLabel: string;
  noPhrases: string[];
  theme: ThemeId;
  questionGif: string;
  celebrationGif: string;
  musicType: MusicSource;
  customAudioUrl: string;
}

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  tagline: string;
  is3D?: boolean;
  previewSwatches: [string, string, string];
  isDark: boolean;
  displayFontClass: string;
  bodyFontClass: string;
  pageBgClass: string;
  cardClass: string;
  mediaFrameClass: string;
  kickerClass: string;
  headingClass: string;
  bodyTextClass: string;
  mutedTextClass: string;
  yesBtnClass: string;
  noBtnClass: string;
  accentTextClass: string;
  floatingBtnClass: string;
  confettiColors: string[];
  dividerClass: string;
  cornerNoteClass: string;
}
