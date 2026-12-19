import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Maximize2,
  Play,
  Square,
  LogIn,
} from 'lucide-react';
import {
  CELEBRATE_MEDIA_PRESETS,
  CLASSIC_THEME_LIST,
  MUSIC_OPTIONS,
  QUESTION_MEDIA_PRESETS,
  RELATIONSHIP_PRESETS,
  THREE_D_THEME_LIST,
} from '../data/presets';
import { isSynthTrack, sharedSynth } from '../lib/audioSynth';
import {
  generateSafeId,
  ProposalReplyRecord,
  saveTrackedProposal,
  TrackedProposalRecord,
} from '../lib/proposalStore';
import { downloadStandaloneHtml } from '../lib/standaloneExporter';
import {
  buildShareUrl,
  isSafeHttpUrl,
  isSafeMediaUrl,
  parseMusicEmbedUrl,
} from '../lib/urlCodec';
import { MusicSource, ProposalConfig, RelationshipId } from '../types/proposal';
import { ProposalCard } from './ProposalCard';
import { RepliesPanel } from './RepliesPanel';

export type EditorTab = 'details' | 'theme' | 'media' | 'music' | 'share' | 'replies';

interface CreatorStudioProps {
  config: ProposalConfig;
  onChange: (next: ProposalConfig) => void;
  onPreviewFullscreen: () => void;
  onOpenRecipientMode: () => void;
  onNotify: (message: string) => void;
  user: User | null;
  authReady: boolean;
  proposals: TrackedProposalRecord[];
  repliesByCard: Record<string, ProposalReplyRecord[]>;
  totalReplies: number;
  notificationsPerm: NotificationPermission | 'unsupported';
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onEnableNotifications: () => Promise<void>;
}

export function CreatorStudio({
  config,
  onChange,
  onPreviewFullscreen,
  onOpenRecipientMode,
  onNotify,
  user,
  authReady,
  proposals,
  repliesByCard,
  totalReplies,
  notificationsPerm,
  onSignIn,
  onSignOut,
  onEnableNotifications,
}: CreatorStudioProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('details');
  const [previewingTrack, setPreviewingTrack] = useState<MusicSource | null>(null);
  const [copied, setCopied] = useState(false);
  const [savingTracked, setSavingTracked] = useState(false);
  const [exporting, setExporting] = useState(false);

  const shareUrl = buildShareUrl(config);

  useEffect(() => {
    return () => {
      sharedSynth.stop();
    };
  }, []);

  const tabs: Array<{ id: EditorTab; label: string }> = [
    { id: 'details', label: 'Details' },
    { id: 'theme', label: 'Theme' },
    { id: 'media', label: 'GIFs' },
    { id: 'music', label: 'Music' },
    { id: 'share', label: 'Share' },
    {
      id: 'replies',
      label: totalReplies > 0 ? `Replies (${totalReplies})` : 'Replies',
    },
  ];

  const updateField = <K extends keyof ProposalConfig>(key: K, value: ProposalConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  // Only update occasion copy — strictly preserve theme, song, GIFs, names, and custom No phrases!
  const applyRelationshipPreset = (relId: RelationshipId) => {
    const preset = RELATIONSHIP_PRESETS.find((r) => r.id === relId);
    if (!preset) return;
    onChange({
      ...config,
      relationship: preset.id,
      question: preset.question,
      celebrationTitle: preset.celebrationTitle,
      celebrationNote: preset.celebrationNote,
    });
  };

  // Optional explicit button if the user actually wants the suggested vibe & music
  const applySuggestedVibe = () => {
    const preset = RELATIONSHIP_PRESETS.find((r) => r.id === config.relationship);
    if (!preset) return;
    onChange({
      ...config,
      theme: preset.suggestedTheme,
      questionGif: preset.suggestedQuestionMedia,
      celebrationGif: preset.suggestedCelebrateMedia,
      musicType: preset.suggestedMusic,
    });
    onNotify(`Applied suggested vibe for ${preset.label}.`);
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.focus();
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }
  };

  const handleCopyLink = async () => {
    if (user) {
      setSavingTracked(true);
      try {
        const nextCardId = config.cardId || generateSafeId('sy');
        const isExisting = proposals.some((p) => p.cardId === nextCardId);
        const nextConfig: ProposalConfig = { ...config, cardId: nextCardId };
        const trackedUrl = buildShareUrl(nextConfig);
        await saveTrackedProposal(nextConfig, nextCardId, trackedUrl, isExisting);
        if (config.cardId !== nextCardId) {
          onChange(nextConfig);
        }
        await copyText(trackedUrl);
        setCopied(true);
        onNotify('Tracked link saved and copied. You will be notified when they reply.');
        window.setTimeout(() => setCopied(false), 2400);
        return;
      } catch {
        onNotify('Could not save tracked link — copied standard link instead.');
      } finally {
        setSavingTracked(false);
      }
    }

    await copyText(shareUrl);
    setCopied(true);
    onNotify('Shareable link copied to clipboard.');
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleToggleTrackPreview = (track: MusicSource) => {
    if (previewingTrack === track) {
      sharedSynth.stop();
      setPreviewingTrack(null);
      return;
    }
    if (isSynthTrack(track)) {
      sharedSynth.start(track);
      setPreviewingTrack(track);
    }
  };

  const handleDownloadHtml = async () => {
    setExporting(true);
    try {
      await downloadStandaloneHtml(config);
      onNotify('Standalone index.html downloaded.');
    } catch {
      onNotify('Could not export the HTML file.');
    } finally {
      setExporting(false);
    }
  };

  const embedCheck =
    config.musicType === 'embed' && config.customAudioUrl.trim()
      ? parseMusicEmbedUrl(config.customAudioUrl)
      : null;

  const mp3Valid =
    config.musicType === 'mp3' && config.customAudioUrl.trim()
      ? isSafeHttpUrl(config.customAudioUrl)
      : true;

  const customQValid = !config.questionGif.trim() || isSafeMediaUrl(config.questionGif);
  const customCValid = !config.celebrationGif.trim() || isSafeMediaUrl(config.celebrationGif);

  return (
    <div className="min-h-screen bg-[#FCF8F9] text-[#271C21]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FCF8F9]/92 backdrop-blur-md border-b border-[#EDE2E6]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('details');
            }}
            className="text-xl font-semibold tracking-tight text-[#2A1820] font-[var(--font-kawaii)] whitespace-nowrap shrink-0"
          >
            SayYes Studio
          </a>

          <nav
            aria-label="Editor sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#6B545D]"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tabular-nums ${
                    active
                      ? 'text-[#B8325C] border-[#D94673]'
                      : 'border-transparent hover:text-[#2A1820]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              disabled={savingTracked}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-full bg-[#D94673] hover:bg-[#BF3560] text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94673] focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  {savingTracked ? 'Saving...' : 'Copy Link'}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile tabs */}
        <div className="md:hidden border-t border-[#F1E6EA] px-4 overflow-x-auto">
          <div className="flex items-center gap-5 min-w-max h-11">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors tabular-nums ${
                    active
                      ? 'text-[#B8325C] border-[#D94673]'
                      : 'text-[#6B545D] border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main 2-column Studio Layout */}
      <div
        id="top"
        className="max-w-[1280px] mx-auto px-5 sm:px-8 py-6 lg:py-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left column: Editor Panel */}
        <section className="lg:col-span-5 bg-white rounded-[24px] border border-[#EDE2E6] p-6 sm:p-7 shadow-[0_14px_40px_-28px_rgba(74,37,51,0.18)]">
          {activeTab === 'details' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-[#2A1820] tracking-tight">
                  Craft your question
                </h2>
                <p className="mt-1 text-sm text-[#705A63]">
                  Switching occasions only updates the suggested wording — your theme, music,
                  and GIFs stay untouched.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-[#5E4750]">
                    Occasion preset
                  </label>
                  <button
                    type="button"
                    onClick={applySuggestedVibe}
                    className="text-xs font-medium text-[#B8325C] hover:text-[#8F2144] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Apply suggested vibe
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {RELATIONSHIP_PRESETS.map((preset) => {
                    const active = config.relationship === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyRelationshipPreset(preset.id)}
                        className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2A1820] text-white'
                            : 'bg-[#F8F1F3] text-[#5B444D] hover:bg-[#F1E4E8]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="recipient-name"
                    className="block text-xs font-semibold text-[#5E4750] mb-1.5"
                  >
                    Recipient name
                  </label>
                  <input
                    id="recipient-name"
                    type="text"
                    value={config.recipientName}
                    maxLength={60}
                    onChange={(e) => updateField('recipientName', e.target.value)}
                    placeholder="e.g. Maya"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FCF8F9] border border-[#E5D7DC] text-sm text-[#2A1820] focus:outline-none focus:ring-2 focus:ring-[#D94673]/40 focus:border-[#D94673]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sender-name"
                    className="block text-xs font-semibold text-[#5E4750] mb-1.5"
                  >
                    Your name
                  </label>
                  <input
                    id="sender-name"
                    type="text"
                    value={config.senderName}
                    maxLength={60}
                    onChange={(e) => updateField('senderName', e.target.value)}
                    placeholder="e.g. Sam"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FCF8F9] border border-[#E5D7DC] text-sm text-[#2A1820] focus:outline-none focus:ring-2 focus:ring-[#D94673]/40 focus:border-[#D94673]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="proposal-question"
                  className="block text-xs font-semibold text-[#5E4750] mb-1.5"
                >
                  Main question
                </label>
                <input
                  id="proposal-question"
                  type="text"
                  value={config.question}
                  maxLength={120}
                  onChange={(e) => updateField('question', e.target.value)}
                  placeholder="Will you be my Valentine?"
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FCF8F9] border border-[#E5D7DC] text-sm text-[#2A1820] focus:outline-none focus:ring-2 focus:ring-[#D94673]/40 focus:border-[#D94673]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="yes-label"
                    className="block text-xs font-semibold text-[#5E4750] mb-1.5"
                  >
                    Yes button text
                  </label>
                  <input
                    id="yes-label"
                    type="text"
                    value={config.yesLabel}
                    maxLength={32}
                    onChange={(e) => updateField('yesLabel', e.target.value)}
                    placeholder="Yes!"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FCF8F9] border border-[#E5D7DC] text-sm text-[#2A1820] focus:outline-none focus:ring-2 focus:ring-[#D94673]/40 focus:border-[#D94673]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="celebration-title"
                    className="block text-xs font-semibold text-[#5E4750] mb-1.5"
                  >
                    Success headline
                  </label>
                  <input
                    id="celebration-title"
                    type="text"
                    value={config.celebrationTitle}
                    maxLength={120}
                    onChange={(e) => updateField('celebrationTitle', e.target.value)}
                    placeholder="Best decision ever!"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FCF8F9] border border-[#E5D7DC] text-sm text-[#2A1820] focus:outline-none focus:ring-2 focus:ring-[#D94673]/40 focus:border-[#D94673]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="celebration-note"
                  className="block text-xs font-semibold text-[#5E4750] mb-1.5"
                >
                  Celebration love note
                </label>
                <textarea
                  id="celebration-note"
                  rows={3}
                  value={config.celebrationNote}
                  maxLength={400}
                  onChange={(e) => updateField('celebrationNote', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FCF8F9] border border-[#E5D7DC] text-sm text-[#2A1820] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#D94673]/40 focus:border-[#D94673] resize-none"
                />
              </div>

              <div>
                <label
                  htmlFor="no-phrases"
                  className="block text-xs font-semibold text-[#5E4750] mb-1"
                >
                  Dodging &ldquo;No&rdquo; button phrases
                </label>
                <p className="text-xs text-[#816972] mb-2">
                  Cycles for 30 dodges. After dodge 30, &ldquo;No&rdquo; becomes clickable and
                  guides them playfully right back to &ldquo;Yes&rdquo;.
                </p>
                <textarea
                  id="no-phrases"
                  rows={4}
                  value={config.noPhrases.join('\n')}
                  onChange={(e) => {
                    const lines = e.target.value
                      .split('\n')
                      .map((l) => l.slice(0, 60));
                    updateField('noPhrases', lines.length > 0 ? lines : ['No']);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FCF8F9] border border-[#E5D7DC] text-xs leading-relaxed text-[#2A1820] focus:outline-none focus:ring-2 focus:ring-[#D94673]/40 focus:border-[#D94673] resize-none"
                />
              </div>
            </div>
          )}

          {activeTab === 'theme' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-[#2A1820] tracking-tight">
                  Choose a vibe
                </h2>
                <p className="mt-1 text-sm text-[#705A63]">
                  Pick a classic illustrated look or an interactive 3D WebGL scene with live
                  card tilt.
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#5E4750]">Interactive 3D themes</h3>
                {THREE_D_THEME_LIST.map((t) => {
                  const selected = config.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateField('theme', t.id)}
                      className={`w-full text-left flex items-center justify-between gap-4 p-4 rounded-2xl border transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#D94673] bg-[#FFF5F8]'
                          : 'border-[#EDE2E6] bg-white hover:bg-[#FCF8F9]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#2A1820]">{t.name}</div>
                        <p className="text-xs text-[#705A63] mt-0.5">{t.tagline}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                        {t.previewSwatches.map((hex, i) => (
                          <span
                            key={i}
                            className="w-5 h-5 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#F2E9EC]">
                <h3 className="text-xs font-semibold text-[#5E4750]">Classic 2D themes</h3>
                {CLASSIC_THEME_LIST.map((t) => {
                  const selected = config.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateField('theme', t.id)}
                      className={`w-full text-left flex items-center justify-between gap-4 p-4 rounded-2xl border transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#D94673] bg-[#FFF5F8]'
                          : 'border-[#EDE2E6] bg-white hover:bg-[#FCF8F9]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#2A1820]">{t.name}</div>
                        <p className="text-xs text-[#705A63] mt-0.5">{t.tagline}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                        {t.previewSwatches.map((hex, i) => (
                          <span
                            key={i}
                            className="w-5 h-5 rounded-full border border-black/10"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'media' && (
            <div className="space-y-7">
              <div>
                <h2 className="text-xl font-semibold text-[#2A1820] tracking-tight">
                  GIFs &amp; illustrations
                </h2>
                <p className="mt-1 text-sm text-[#705A63]">
                  Pick a curated preset or paste any direct .gif image URL from Giphy or Tenor.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-[#5E4750]">Question screen</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
                  {QUESTION_MEDIA_PRESETS.map((item) => {
                    const active = config.questionGif === item.url;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => updateField('questionGif', item.url)}
                        className={`text-left rounded-xl overflow-hidden border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D94673] ring-2 ring-[#D94673]/25'
                            : 'border-[#EDE2E6] hover:border-[#D3BEC6]'
                        }`}
                      >
                        <div className="aspect-square bg-[#FCF5F7] overflow-hidden">
                          <img
                            src={item.url}
                            alt={item.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="px-2 py-1.5 bg-white">
                          <p className="text-[11px] font-semibold text-[#2A1820] truncate">
                            {item.label}
                          </p>
                          <p className="text-[10px] text-[#7A636C]">{item.sourceLabel}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div>
                  <label htmlFor="custom-q-gif" className="block text-xs text-[#705A63] mb-1">
                    Custom question GIF URL
                  </label>
                  <input
                    id="custom-q-gif"
                    type="url"
                    value={config.questionGif.startsWith('/src/') ? '' : config.questionGif}
                    onChange={(e) =>
                      updateField(
                        'questionGif',
                        e.target.value.trim() || QUESTION_MEDIA_PRESETS[0].url,
                      )
                    }
                    placeholder="https://media.giphy.com/media/.../giphy.gif"
                    className={`w-full px-3.5 py-2 min-h-[40px] rounded-xl bg-[#FCF8F9] border text-xs text-[#2A1820] focus:outline-none focus:ring-2 ${
                      customQValid
                        ? 'border-[#E5D7DC] focus:ring-[#D94673]/40'
                        : 'border-red-400 focus:ring-red-300'
                    }`}
                  />
                  {!customQValid && (
                    <p className="mt-1 text-xs text-red-600">
                      Enter a valid http(s) direct image or GIF URL.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3 pt-5 border-t border-[#F2E9EC]">
                <h3 className="text-xs font-semibold text-[#5E4750]">Celebration screen</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
                  {CELEBRATE_MEDIA_PRESETS.map((item) => {
                    const active = config.celebrationGif === item.url;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => updateField('celebrationGif', item.url)}
                        className={`text-left rounded-xl overflow-hidden border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D94673] ring-2 ring-[#D94673]/25'
                            : 'border-[#EDE2E6] hover:border-[#D3BEC6]'
                        }`}
                      >
                        <div className="aspect-square bg-[#FCF5F7] overflow-hidden">
                          <img
                            src={item.url}
                            alt={item.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="px-2 py-1.5 bg-white">
                          <p className="text-[11px] font-semibold text-[#2A1820] truncate">
                            {item.label}
                          </p>
                          <p className="text-[10px] text-[#7A636C]">{item.sourceLabel}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div>
                  <label htmlFor="custom-c-gif" className="block text-xs text-[#705A63] mb-1">
                    Custom celebration GIF URL
                  </label>
                  <input
                    id="custom-c-gif"
                    type="url"
                    value={config.celebrationGif.startsWith('/src/') ? '' : config.celebrationGif}
                    onChange={(e) =>
                      updateField(
                        'celebrationGif',
                        e.target.value.trim() || CELEBRATE_MEDIA_PRESETS[0].url,
                      )
                    }
                    placeholder="https://media.giphy.com/media/.../giphy.gif"
                    className={`w-full px-3.5 py-2 min-h-[40px] rounded-xl bg-[#FCF8F9] border text-xs text-[#2A1820] focus:outline-none focus:ring-2 ${
                      customCValid
                        ? 'border-[#E5D7DC] focus:ring-[#D94673]/40'
                        : 'border-red-400 focus:ring-red-300'
                    }`}
                  />
                  {!customCValid && (
                    <p className="mt-1 text-xs text-red-600">
                      Enter a valid http(s) direct image or GIF URL.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'music' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-[#2A1820] tracking-tight">
                  Background music
                </h2>
                <p className="mt-1 text-sm text-[#705A63]">
                  Plays gently after the recipient&apos;s first tap or click, with a floating
                  mute button.
                </p>
              </div>

              <div className="space-y-2.5">
                {MUSIC_OPTIONS.map((opt) => {
                  const active = config.musicType === opt.id;
                  const isPreviewing = previewingTrack === opt.id;
                  return (
                    <div
                      key={opt.id}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-colors ${
                        active
                          ? 'border-[#D94673] bg-[#FFF5F8]'
                          : 'border-[#EDE2E6] bg-white hover:bg-[#FCF8F9]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => updateField('musicType', opt.id)}
                        className="flex-1 text-left cursor-pointer min-w-0"
                      >
                        <div className="text-sm font-semibold text-[#2A1820]">{opt.label}</div>
                        <div className="text-xs text-[#705A63] mt-0.5">{opt.description}</div>
                      </button>

                      {opt.kind === 'synth' && (
                        <button
                          type="button"
                          onClick={() => {
                            updateField('musicType', opt.id);
                            handleToggleTrackPreview(opt.id);
                          }}
                          aria-label={isPreviewing ? `Stop ${opt.label}` : `Preview ${opt.label}`}
                          className={`min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                            isPreviewing
                              ? 'bg-[#D94673] text-white'
                              : 'bg-[#F5EBEE] text-[#6B3B4C] hover:bg-[#EBD9DF]'
                          }`}
                        >
                          {isPreviewing ? (
                            <Square className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true" />
                          ) : (
                            <Play className="w-3.5 h-3.5 ml-0.5" fill="currentColor" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {(config.musicType === 'mp3' || config.musicType === 'embed') && (
                <div className="pt-2">
                  <label
                    htmlFor="custom-audio-url"
                    className="block text-xs font-semibold text-[#5E4750] mb-1.5"
                  >
                    {config.musicType === 'mp3'
                      ? 'Direct MP3 / OGG audio link'
                      : 'YouTube or Spotify link'}
                  </label>
                  <input
                    id="custom-audio-url"
                    type="url"
                    value={config.customAudioUrl}
                    onChange={(e) => updateField('customAudioUrl', e.target.value)}
                    placeholder={
                      config.musicType === 'mp3'
                        ? 'https://example.com/romantic-song.mp3'
                        : 'https://open.spotify.com/track/... or https://youtu.be/...'
                    }
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FCF8F9] border border-[#E5D7DC] text-xs text-[#2A1820] focus:outline-none focus:ring-2 focus:ring-[#D94673]/40 focus:border-[#D94673]"
                  />
                  {config.musicType === 'embed' && config.customAudioUrl.trim() && (
                    <p
                      className={`mt-1.5 text-xs ${
                        embedCheck ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {embedCheck
                        ? `Valid ${embedCheck.provider === 'youtube' ? 'YouTube' : 'Spotify'} track detected.`
                        : 'Paste a standard YouTube video URL or Spotify track/playlist URL.'}
                    </p>
                  )}
                  {config.musicType === 'mp3' && !mp3Valid && (
                    <p className="mt-1.5 text-xs text-red-600">
                      Please enter a valid http(s) URL pointing to an audio file.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'share' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-[#2A1820] tracking-tight">
                  Share your link
                </h2>
                <p className="mt-1 text-sm text-[#705A63]">
                  {user
                    ? 'Saving a tracked link notifies you live the moment they say yes — with their private dodge count.'
                    : 'Copy a link instantly, or sign in with Google to track replies and hidden dodge attempts.'}
                </p>
              </div>

              {!user && authReady && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E5D7DC] bg-[#FFF5F8] hover:bg-[#FDEBF0] text-sm font-medium text-[#B8325C] transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  Sign in with Google for reply notifications
                </button>
              )}

              <div>
                <label
                  htmlFor="share-url-output"
                  className="block text-xs font-semibold text-[#5E4750] mb-1.5"
                >
                  Generated proposal URL
                </label>
                <div className="flex gap-2">
                  <input
                    id="share-url-output"
                    type="text"
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FCF8F9] border border-[#E5D7DC] text-xs font-mono text-[#4A3840] focus:outline-none focus:ring-2 focus:ring-[#D94673]/30"
                  />
                </div>
                <p className="mt-2 text-xs text-[#7D656E] tabular-nums">
                  {shareUrl.length} characters · Theme: {config.theme} ·{' '}
                  {user ? 'Reply tracking enabled' : 'No tracking (guest link)'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  disabled={savingTracked}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-full bg-[#D94673] hover:bg-[#BF3560] text-white text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Link Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      {user ? 'Save & Copy Tracked Link' : 'Copy Shareable Link'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onPreviewFullscreen}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-full bg-[#F7EFF2] hover:bg-[#EEE1E6] text-[#3A242D] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                  Preview
                </button>
              </div>

              <div className="pt-5 border-t border-[#F2E9EC] space-y-3">
                <button
                  type="button"
                  onClick={onOpenRecipientMode}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E5D7DC] bg-white hover:bg-[#FCF8F9] text-sm font-medium text-[#3A242D] transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  Open as Recipient URL
                </button>

                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  disabled={exporting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E5D7DC] bg-[#FCF8F9] hover:bg-[#F5ECF0] text-sm font-medium text-[#3A242D] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {exporting ? 'Preparing single index.html...' : 'Download Standalone index.html'}
                </button>
                <p className="text-xs text-[#7E6670] leading-relaxed">
                  Exports a self-contained single HTML file powered by Tailwind CDN and Canvas
                  Confetti CDN for instant hosting on GitHub Pages, Vercel, or Netlify.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'replies' && (
            <RepliesPanel
              user={user}
              authReady={authReady}
              proposals={proposals}
              repliesByCard={repliesByCard}
              notificationsPerm={notificationsPerm}
              onSignIn={onSignIn}
              onSignOut={onSignOut}
              onEnableNotifications={onEnableNotifications}
              onNotify={onNotify}
            />
          )}
        </section>

        {/* Right column: Sticky Live Interactive Stage */}
        <section className="lg:col-span-7 lg:sticky lg:top-24 space-y-3">
          <div className="flex items-center justify-between gap-4 px-1">
            <div className="flex items-center gap-2 text-xs text-[#745D66]">
              <span className="font-semibold text-[#3C2831]">Live preview</span>
              <span aria-hidden="true">·</span>
              <span>Dodge counts stay hidden from recipients</span>
            </div>
            <button
              type="button"
              onClick={onPreviewFullscreen}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8325C] hover:text-[#8F2144] whitespace-nowrap py-1 cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              Fullscreen Preview
            </button>
          </div>

          <div className="rounded-[26px] border border-[#E9DCE0] p-2 bg-white shadow-[0_18px_50px_-28px_rgba(74,37,51,0.22)]">
            <ProposalCard config={config} mode="embedded-preview" />
          </div>
        </section>
      </div>
    </div>
  );
}
