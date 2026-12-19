import {
  DEFAULT_CONFIG,
  DEFAULT_NO_PHRASES,
  MEDIA_PRESETS,
  MUSIC_OPTIONS,
  RELATIONSHIP_PRESETS,
  THEMES,
} from '../data/presets';
import { MusicSource, ProposalConfig, RelationshipId, ThemeId } from '../types/proposal';

interface CompactPayload {
  id?: string; // cardId for reply tracking
  r?: string; // recipientName
  s?: string; // senderName
  rel?: RelationshipId;
  q?: string; // question
  ct?: string; // celebrationTitle
  cn?: string; // celebrationNote
  y?: string; // yesLabel
  np?: string[]; // noPhrases
  t?: ThemeId; // theme
  qg?: string; // questionGif (URL or preset id)
  cg?: string; // celebrationGif (URL or preset id)
  mt?: MusicSource; // musicType
  au?: string; // customAudioUrl
}

const MAX_SHORT_TEXT = 120;
const MAX_NOTE_TEXT = 400;

export function isSafeMediaUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  // Allow app-local generated asset paths
  if (trimmed.startsWith('/src/assets/')) return true;
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface ParsedEmbed {
  provider: 'youtube' | 'spotify';
  embedUrl: string;
  height: number;
}

export function parseMusicEmbedUrl(raw: string): ParsedEmbed | null {
  if (!isSafeHttpUrl(raw)) return null;
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube watch / short / shorts / embed URLs
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0];
      if (id && /^[\w-]{6,20}$/.test(id)) {
        return {
          provider: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&loop=1&playlist=${id}&rel=0`,
          height: 168,
        };
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      let id = u.searchParams.get('v') ?? '';
      if (!id && u.pathname.startsWith('/embed/')) {
        id = u.pathname.replace('/embed/', '').split('/')[0];
      }
      if (!id && u.pathname.startsWith('/shorts/')) {
        id = u.pathname.replace('/shorts/', '').split('/')[0];
      }
      if (id && /^[\w-]{6,20}$/.test(id)) {
        return {
          provider: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&loop=1&playlist=${id}&rel=0`,
          height: 168,
        };
      }
    }

    // Spotify track / album / playlist / episode URLs
    if (host === 'open.spotify.com') {
      const cleanPath = u.pathname.replace(/^\/embed/, '');
      const match = cleanPath.match(/^\/(track|album|playlist|episode)\/([A-Za-z0-9]+)/);
      if (match) {
        return {
          provider: 'spotify',
          embedUrl: `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`,
          height: match[1] === 'track' ? 80 : 152,
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

function encodeMediaToken(url: string): string {
  const matched = MEDIA_PRESETS.find((p) => p.url === url);
  return matched ? `preset:${matched.id}` : url;
}

function decodeMediaToken(token: string | undefined, fallback: string): string {
  if (!token) return fallback;
  if (token.startsWith('preset:')) {
    const id = token.slice('preset:'.length);
    const preset = MEDIA_PRESETS.find((p) => p.id === id);
    if (preset) return preset.url;
  }
  return isSafeMediaUrl(token) ? token.trim() : fallback;
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): string {
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function sanitizeTheme(value: string | undefined): ThemeId {
  if (value && value in THEMES) return value as ThemeId;
  return DEFAULT_CONFIG.theme;
}

function sanitizeRelationship(value: string | undefined): RelationshipId {
  const exists = RELATIONSHIP_PRESETS.some((r) => r.id === value);
  return exists ? (value as RelationshipId) : DEFAULT_CONFIG.relationship;
}

function sanitizeMusic(value: string | undefined): MusicSource {
  const exists = MUSIC_OPTIONS.some((m) => m.id === value);
  return exists ? (value as MusicSource) : DEFAULT_CONFIG.musicType;
}

function sanitizeConfig(raw: Partial<CompactPayload>): ProposalConfig {
  const validPhrases = Array.isArray(raw.np)
    ? raw.np
        .map((p) => (typeof p === 'string' ? p.trim().slice(0, 60) : ''))
        .filter(Boolean)
        .slice(0, 14)
    : [];

  const safeCardId =
    typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{6,64}$/.test(raw.id)
      ? raw.id
      : undefined;

  return {
    cardId: safeCardId,
    recipientName: (raw.r ?? '').trim().slice(0, 60),
    senderName: (raw.s ?? '').trim().slice(0, 60),
    relationship: sanitizeRelationship(raw.rel),
    question: (raw.q ?? DEFAULT_CONFIG.question).trim().slice(0, MAX_SHORT_TEXT) || DEFAULT_CONFIG.question,
    celebrationTitle:
      (raw.ct ?? DEFAULT_CONFIG.celebrationTitle).trim().slice(0, MAX_SHORT_TEXT) ||
      DEFAULT_CONFIG.celebrationTitle,
    celebrationNote:
      (raw.cn ?? DEFAULT_CONFIG.celebrationNote).trim().slice(0, MAX_NOTE_TEXT) ||
      DEFAULT_CONFIG.celebrationNote,
    yesLabel: (raw.y ?? DEFAULT_CONFIG.yesLabel).trim().slice(0, 32) || DEFAULT_CONFIG.yesLabel,
    noPhrases: validPhrases.length >= 2 ? validPhrases : DEFAULT_NO_PHRASES,
    theme: sanitizeTheme(raw.t),
    questionGif: decodeMediaToken(raw.qg, DEFAULT_CONFIG.questionGif),
    celebrationGif: decodeMediaToken(raw.cg, DEFAULT_CONFIG.celebrationGif),
    musicType: sanitizeMusic(raw.mt),
    customAudioUrl: raw.au && isSafeHttpUrl(raw.au) ? raw.au.trim() : '',
  };
}

export function encodeConfigToQuery(config: ProposalConfig): string {
  const payload: CompactPayload = {
    id:
      config.cardId && /^[a-zA-Z0-9_-]{6,64}$/.test(config.cardId)
        ? config.cardId
        : undefined,
    r: config.recipientName.trim() || undefined,
    s: config.senderName.trim() || undefined,
    rel: config.relationship,
    q: config.question.trim(),
    ct: config.celebrationTitle.trim(),
    cn: config.celebrationNote.trim(),
    y: config.yesLabel.trim() || 'Yes!',
    t: config.theme,
    qg: encodeMediaToken(config.questionGif),
    cg: encodeMediaToken(config.celebrationGif),
    mt: config.musicType,
    au:
      (config.musicType === 'mp3' || config.musicType === 'embed') &&
      isSafeHttpUrl(config.customAudioUrl)
        ? config.customAudioUrl.trim()
        : undefined,
  };

  // Only embed custom phrase lists if modified from defaults
  const cleanedPhrases = config.noPhrases.map((p) => p.trim()).filter(Boolean);
  const sameAsDefault =
    cleanedPhrases.length === DEFAULT_NO_PHRASES.length &&
    cleanedPhrases.every((phrase, idx) => phrase === DEFAULT_NO_PHRASES[idx]);
  if (cleanedPhrases.length > 0 && !sameAsDefault) {
    payload.np = cleanedPhrases;
  }

  const encoded = toBase64Url(JSON.stringify(payload));
  const params = new URLSearchParams();
  params.set('p', encoded);
  return params.toString();
}

export function buildShareUrl(config: ProposalConfig): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?${encodeConfigToQuery(config)}`;
}

export function parseProposalFromLocation(): {
  isRecipientMode: boolean;
  config: ProposalConfig;
} {
  const params = new URLSearchParams(window.location.search);
  const packed = params.get('p');

  if (packed) {
    try {
      const parsed = JSON.parse(fromBase64Url(packed)) as Partial<CompactPayload>;
      if (parsed && typeof parsed === 'object') {
        return {
          isRecipientMode: true,
          config: sanitizeConfig(parsed),
        };
      }
    } catch {
      // Fallback to plain query params or default creator mode
    }
  }

  // Also support plain human-readable query parameters (?to=Maya&q=...&theme=midnight)
  const hasPlainParams =
    params.has('q') ||
    params.has('to') ||
    params.has('theme') ||
    params.has('note') ||
    params.has('rel');

  if (hasPlainParams) {
    return {
      isRecipientMode: true,
      config: sanitizeConfig({
        r: params.get('to') ?? undefined,
        s: params.get('from') ?? undefined,
        rel: (params.get('rel') as RelationshipId | null) ?? undefined,
        q: params.get('q') ?? undefined,
        ct: params.get('title') ?? undefined,
        cn: params.get('note') ?? undefined,
        y: params.get('yes') ?? undefined,
        t: (params.get('theme') as ThemeId | null) ?? undefined,
        qg: params.get('qgif') ?? undefined,
        cg: params.get('cgif') ?? undefined,
        mt: (params.get('music') as MusicSource | null) ?? undefined,
        au: params.get('audio') ?? undefined,
      }),
    };
  }

  return {
    isRecipientMode: false,
    config: DEFAULT_CONFIG,
  };
}
