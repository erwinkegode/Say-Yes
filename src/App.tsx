/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { CreatorStudio } from './components/CreatorStudio';
import { ProposalCard } from './components/ProposalCard';
import { auth, googleProvider } from './firebase';
import { sharedSynth } from './lib/audioSynth';
import {
  ProposalReplyRecord,
  subscribeToCreatorProposals,
  subscribeToProposalReplies,
  TrackedProposalRecord,
} from './lib/proposalStore';
import { encodeConfigToQuery, parseProposalFromLocation } from './lib/urlCodec';
import { ProposalConfig } from './types/proposal';

type AppView = 'creator' | 'fullscreen-preview' | 'recipient';

export default function App() {
  const [initial] = useState(() => parseProposalFromLocation());
  const [config, setConfig] = useState<ProposalConfig>(initial.config);
  const [view, setView] = useState<AppView>(
    initial.isRecipientMode ? 'recipient' : 'creator',
  );
  const [toast, setToast] = useState<string | null>(null);

  // Firebase creator auth & live reply tracking state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [proposals, setProposals] = useState<TrackedProposalRecord[]>([]);
  const [repliesByCard, setRepliesByCard] = useState<Record<string, ProposalReplyRecord[]>>(
    {},
  );
  const [notificationsPerm, setNotificationsPerm] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported',
  );

  // Track seen reply IDs so only brand-new incoming replies fire alerts
  const seenReplyIdsRef = useRef<Set<string>>(new Set());
  const initialRepliesLoadedRef = useRef<Set<string>>(new Set());

  const notify = (message: string) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Listen to Google Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (!u) {
        setProposals([]);
        setRepliesByCard({});
        seenReplyIdsRef.current.clear();
        initialRepliesLoadedRef.current.clear();
      }
    });
    return unsub;
  }, []);

  // Subscribe to creator's tracked proposals (only in Creator mode when authenticated)
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || view === 'recipient') return;
    const unsub = subscribeToCreatorProposals(
      uid,
      (list) => setProposals(list),
      () => notify('Could not sync tracked proposals.'),
    );
    return unsub;
  }, [authReady, uid, view]);

  // Subscribe to replies for up to 10 most recent tracked cards to alert live
  const trackedIdsKey = useMemo(
    () =>
      proposals
        .slice(0, 10)
        .map((p) => p.cardId)
        .join(','),
    [proposals],
  );

  useEffect(() => {
    if (!authReady || !uid || !trackedIdsKey || view === 'recipient') return;
    const activeCards = proposals.slice(0, 10);
    const unsubs = activeCards.map((prop) =>
      subscribeToProposalReplies(prop.cardId, (replies) => {
        setRepliesByCard((prev) => ({ ...prev, [prop.cardId]: replies }));

        const isInitial = !initialRepliesLoadedRef.current.has(prop.cardId);
        if (isInitial) {
          initialRepliesLoadedRef.current.add(prop.cardId);
          replies.forEach((r) => seenReplyIdsRef.current.add(r.id));
          return;
        }

        // Notify creator immediately when a brand-new reply arrives!
        replies.forEach((r) => {
          if (seenReplyIdsRef.current.has(r.id)) return;
          seenReplyIdsRef.current.add(r.id);

          const who = prop.recipientName ? prop.recipientName : 'Someone';
          const detail =
            r.confirmationRounds > 0
              ? `after ${r.dodgeCount} dodges & ${r.confirmationRounds} confirmation steps`
              : `after ${r.dodgeCount} dodge${r.dodgeCount === 1 ? '' : 's'}`;
          const msg = `${who} said YES! (${detail})`;
          setToast(msg);
          sharedSynth.playCelebrationChime();

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            try {
              new Notification('SayYes Studio — New Reply!', { body: msg });
            } catch {
              // Ignore browser notification errors in restricted iframes
            }
          }
        });
      }),
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, uid, trackedIdsKey, view]);

  const totalReplies = useMemo(
    () => Object.values(repliesByCard).reduce((sum, list) => sum + (list.length > 0 ? 1 : 0), 0),
    [repliesByCard],
  );

  // Sync page title cleanly
  useEffect(() => {
    if (view === 'recipient') {
      document.title = config.recipientName.trim()
        ? `For ${config.recipientName.trim()} — ${config.question}`
        : config.question;
    } else {
      document.title = 'SayYes Studio — Playful Proposal Card Creator';
    }
  }, [view, config.recipientName, config.question]);

  // Support browser back/forward
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseProposalFromLocation();
      setConfig(parsed.config);
      setView(parsed.isRecipientMode ? 'recipient' : 'creator');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in — reply notifications are ready.');
    } catch {
      notify('Sign-in was canceled or blocked by the browser.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    notify('Signed out.');
  };

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationsPerm('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationsPerm(result);
      if (result === 'granted') {
        notify('Browser notifications enabled.');
      }
    } catch {
      notify('Browser notifications are unavailable here.');
    }
  };

  const handleOpenRecipientMode = () => {
    const query = encodeConfigToQuery(config);
    const nextUrl = `${window.location.pathname}?${query}`;
    window.history.pushState({}, '', nextUrl);
    setView('recipient');
  };

  const handleCreateOwn = () => {
    window.history.pushState({}, '', window.location.pathname);
    setView('creator');
  };

  return (
    <>
      {view === 'creator' && (
        <CreatorStudio
          config={config}
          onChange={setConfig}
          onPreviewFullscreen={() => setView('fullscreen-preview')}
          onOpenRecipientMode={handleOpenRecipientMode}
          onNotify={notify}
          user={user}
          authReady={authReady}
          proposals={proposals}
          repliesByCard={repliesByCard}
          totalReplies={totalReplies}
          notificationsPerm={notificationsPerm}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onEnableNotifications={handleEnableNotifications}
        />
      )}

      {view === 'fullscreen-preview' && (
        <ProposalCard
          config={config}
          mode="fullscreen-preview"
          onExitPreview={() => setView('creator')}
        />
      )}

      {view === 'recipient' && (
        <ProposalCard
          config={config}
          mode="recipient"
          onCreateOwn={handleCreateOwn}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-[60] max-w-[92vw] text-center px-5 py-2.5 rounded-full bg-[#2A1820] text-white text-sm font-medium shadow-xl anim-toast"
        >
          {toast}
        </div>
      )}
    </>
  );
}
