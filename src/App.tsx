/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { CreatorStudio } from './components/CreatorStudio';
import { ProposalCard } from './components/ProposalCard';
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

  const notify = (message: string) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Keep page title synced cleanly when in recipient mode
  useEffect(() => {
    if (view === 'recipient') {
      document.title = config.recipientName.trim()
        ? `For ${config.recipientName.trim()} — ${config.question}`
        : config.question;
    } else {
      document.title = 'SayYes Studio — Playful Proposal Card Creator';
    }
  }, [view, config.recipientName, config.question]);

  // Allow browser back/forward navigation between recipient and creator mode
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseProposalFromLocation();
      setConfig(parsed.config);
      setView(parsed.isRecipientMode ? 'recipient' : 'creator');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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

      {/* Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-[60] px-5 py-2.5 rounded-full bg-[#2A1820] text-white text-sm font-medium shadow-xl whitespace-nowrap anim-toast"
        >
          {toast}
        </div>
      )}
    </>
  );
}
