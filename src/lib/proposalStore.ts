import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { ProposalConfig, RelationshipId, ThemeId } from '../types/proposal';

export interface TrackedProposalRecord {
  cardId: string;
  ownerId: string;
  recipientName: string;
  senderName: string;
  relationship: RelationshipId;
  question: string;
  theme: ThemeId;
  shareUrl: string;
  createdAt: Timestamp | null;
}

export interface ProposalReplyRecord {
  id: string;
  cardId: string;
  answer: 'yes';
  dodgeCount: number;
  confirmationRounds: number;
  repliedAt: Timestamp | null;
}

export function generateSafeId(prefix = 'sy'): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export function isValidCardId(id: string | undefined): id is string {
  return typeof id === 'string' && id.length >= 6 && id.length <= 64 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export async function saveTrackedProposal(
  config: ProposalConfig,
  cardId: string,
  shareUrl: string,
  isExisting = false,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  if (!isValidCardId(cardId)) return;

  const path = `proposals/${cardId}`;
  const ref = doc(db, 'proposals', cardId);
  const mutableFields = {
    recipientName: config.recipientName.trim().slice(0, 60),
    senderName: config.senderName.trim().slice(0, 60),
    relationship: config.relationship,
    question: (config.question.trim() || 'Will you be my Valentine?').slice(0, 120),
    theme: config.theme,
    shareUrl: shareUrl.slice(0, 2000),
  };

  try {
    if (isExisting) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        cardId,
        ownerId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteTrackedProposal(cardId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !isValidCardId(cardId)) return;
  const path = `proposals/${cardId}`;
  try {
    await deleteDoc(doc(db, 'proposals', cardId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitProposalReply(
  cardId: string,
  dodgeCount: number,
  confirmationRounds: number,
): Promise<boolean> {
  if (!isValidCardId(cardId)) return false;

  const replyId = generateSafeId('rp');
  const path = `proposals/${cardId}/replies/${replyId}`;
  const safeDodges = Math.max(0, Math.min(500, Math.round(dodgeCount)));
  const safeConfirmations = Math.max(0, Math.min(50, Math.round(confirmationRounds)));

  try {
    await setDoc(doc(db, 'proposals', cardId, 'replies', replyId), {
      cardId,
      answer: 'yes',
      dodgeCount: safeDodges,
      confirmationRounds: safeConfirmations,
      repliedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    // Gracefully skip if link was created offline/without tracking
    console.warn('Could not save tracked reply:', path, error);
    return false;
  }
}

export function subscribeToCreatorProposals(
  uid: string,
  onUpdate: (proposals: TrackedProposalRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'proposals';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(25),
  );

  return onSnapshot(
    q,
    (snap) => {
      const items: TrackedProposalRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          cardId: String(data.cardId || d.id),
          ownerId: String(data.ownerId || uid),
          recipientName: String(data.recipientName || ''),
          senderName: String(data.senderName || ''),
          relationship: data.relationship as RelationshipId,
          question: String(data.question || ''),
          theme: data.theme as ThemeId,
          shareUrl: String(data.shareUrl || ''),
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
        };
      });
      items.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    },
  );
}

export function subscribeToProposalReplies(
  cardId: string,
  onUpdate: (replies: ProposalReplyRecord[]) => void,
): Unsubscribe {
  const path = `proposals/${cardId}/replies`;
  const q = query(collection(db, 'proposals', cardId, 'replies'), limit(20));

  return onSnapshot(
    q,
    (snap) => {
      const items: ProposalReplyRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          cardId: String(data.cardId || cardId),
          answer: 'yes',
          dodgeCount: typeof data.dodgeCount === 'number' ? data.dodgeCount : 0,
          confirmationRounds:
            typeof data.confirmationRounds === 'number' ? data.confirmationRounds : 0,
          repliedAt: data.repliedAt instanceof Timestamp ? data.repliedAt : null,
        };
      });
      items.sort((a, b) => (b.repliedAt?.toMillis() ?? 0) - (a.repliedAt?.toMillis() ?? 0));
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}
