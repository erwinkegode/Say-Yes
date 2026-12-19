import { useState } from 'react';
import { Bell, Copy, LogIn, LogOut, Trash2, Check } from 'lucide-react';
import { User } from 'firebase/auth';
import { THEMES } from '../data/presets';
import {
  deleteTrackedProposal,
  ProposalReplyRecord,
  TrackedProposalRecord,
} from '../lib/proposalStore';

interface RepliesPanelProps {
  user: User | null;
  authReady: boolean;
  proposals: TrackedProposalRecord[];
  repliesByCard: Record<string, ProposalReplyRecord[]>;
  notificationsPerm: NotificationPermission | 'unsupported';
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onEnableNotifications: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function formatTime(ms: number | null): string {
  if (!ms) return 'Just now';
  try {
    return new Date(ms).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Recently';
  }
}

export function RepliesPanel({
  user,
  authReady,
  proposals,
  repliesByCard,
  notificationsPerm,
  onSignIn,
  onSignOut,
  onEnableNotifications,
  onNotify,
}: RepliesPanelProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleSignInClick = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  const handleCopy = async (cardId: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(cardId);
    onNotify('Tracked link copied.');
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (cardId: string) => {
    setDeletingId(cardId);
    try {
      await deleteTrackedProposal(cardId);
      onNotify('Tracked card removed.');
    } finally {
      setDeletingId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="py-10 text-center text-sm text-[#705A63]">
        Loading reply tracker...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-[#2A1820] tracking-tight">
            Replies &amp; alerts
          </h2>
          <p className="mt-1 text-sm text-[#705A63] leading-relaxed">
            Dodge counts are kept completely hidden from recipients. Sign in to save tracked
            links, see how many times they tried to dodge &ldquo;No&rdquo;, and get notified
            live the moment they say yes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignInClick}
          disabled={signingIn}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-full bg-[#2A1820] hover:bg-[#3E2430] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
        >
          <LogIn className="w-4 h-4" aria-hidden="true" />
          {signingIn ? 'Signing in...' : 'Sign in with Google'}
        </button>

        <p className="text-xs text-[#816972] leading-relaxed">
          Recipients never need to sign in — they simply open your link, play along, and
          their final reply syncs straight here privately.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#2A1820] tracking-tight">
            Replies &amp; alerts
          </h2>
          <p className="mt-0.5 text-xs text-[#705A63] truncate max-w-[220px]">
            {user.displayName || user.email || 'Signed in'}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#705A63] hover:text-[#2A1820] py-1.5 px-2.5 rounded-lg hover:bg-[#F5ECF0] transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Sign out
        </button>
      </div>

      {/* Browser notification opt-in */}
      <div className="flex items-center justify-between gap-3 py-3 border-y border-[#F2E9EC]">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#2A1820] flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-[#B8325C]" aria-hidden="true" />
            Live notifications
          </div>
          <p className="text-xs text-[#705A63] mt-0.5">
            {notificationsPerm === 'granted'
              ? 'Browser alerts active when someone says yes.'
              : notificationsPerm === 'denied'
                ? 'Blocked in browser settings — in-app alerts stay active.'
                : notificationsPerm === 'unsupported'
                  ? 'In-app alerts & sound chime are active.'
                  : 'Get a desktop alert the moment a reply arrives.'}
          </p>
        </div>
        {notificationsPerm === 'default' && (
          <button
            type="button"
            onClick={onEnableNotifications}
            className="px-3.5 py-2 min-h-[36px] rounded-full bg-[#FFF0F4] hover:bg-[#FDE2EA] text-[#B8325C] text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0 transition-colors"
          >
            Enable
          </button>
        )}
      </div>

      {/* Tracked proposal cards */}
      {proposals.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <p className="text-sm font-medium text-[#3A242D]">No tracked links yet</p>
          <p className="text-xs text-[#7A636C] leading-relaxed max-w-xs mx-auto">
            Open the Share tab and click &ldquo;Save &amp; Copy Tracked Link&rdquo; to start
            receiving replies and secret dodge counts.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#F2E9EC]">
          {proposals.map((prop) => {
            const replies = repliesByCard[prop.cardId] || [];
            const latest = replies[0] || null;
            const themeName = THEMES[prop.theme]?.name || prop.theme;
            const isCopied = copiedId === prop.cardId;

            return (
              <div key={prop.cardId} className="py-4 first:pt-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2A1820] truncate">
                      {prop.recipientName ? `For ${prop.recipientName}` : 'Untitled card'}
                    </p>
                    <p className="text-xs text-[#705A63] truncate mt-0.5">{prop.question}</p>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                      latest ? 'text-[#059669]' : 'text-[#8C6D79]'
                    }`}
                  >
                    {latest ? 'Said Yes!' : 'Waiting'}
                  </span>
                </div>

                {/* Unboxed metadata row with typographic separators */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#705A63] tabular-nums">
                  <span>{themeName}</span>
                  {latest ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#B8325C]">
                        {latest.dodgeCount} {latest.dodgeCount === 1 ? 'dodge' : 'dodges'}
                      </span>
                      {latest.confirmationRounds > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {latest.confirmationRounds} confirm{' '}
                            {latest.confirmationRounds === 1 ? 'step' : 'steps'}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{formatTime(latest.repliedAt?.toMillis() ?? null)}</span>
                    </>
                  ) : (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>No reply yet</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(prop.cardId, prop.shareUrl)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#5E4750] hover:text-[#B8325C] cursor-pointer transition-colors"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(prop.cardId)}
                    disabled={deletingId === prop.cardId}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#8A717B] hover:text-red-600 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
