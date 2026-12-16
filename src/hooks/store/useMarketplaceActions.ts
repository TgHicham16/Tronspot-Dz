/**
 * Marketplace Domain Actions:
 * - Creating freight & empty-return listings
 * - Submitting private offers & in-app chat messaging
 * - Opt-in phone sharing (hidden by default)
 * - Mutual deal confirmation, mandatory ratings, cancellations, and abuse reports
 */
import { Dispatch, SetStateAction, useCallback } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  ChatMessage,
  Conversation,
  Listing,
  RatingRecord,
  ReportReason,
  ReportRecord,
  UserPrivateContact,
  UserPublicProfile,
} from '../../types/marketplace';
import {
  canUserPostEmptyReturn,
  computeUpdatedRating,
  ListingDraftInput,
  validateListingInput,
  validateOfferInput,
  validatePhoneInput,
  validateRatingInput,
} from '../../utils/logistics';
import { hasActiveVipTier } from '../../utils/workspaceTheme';
import { ShowToastFn, toIso } from './storage';

interface UseMarketplaceActionsDeps {
  isCloudMode: boolean;
  firebaseUser: FirebaseUser | null;
  currentUserId: string;
  profile: UserPublicProfile;
  privateContact: UserPrivateContact;
  conversations: Conversation[];
  ratingGateAllowed: boolean;
  setProfile: Dispatch<SetStateAction<UserPublicProfile>>;
  setDemoListings: Dispatch<SetStateAction<Listing[]>>;
  setDemoConversations: Dispatch<SetStateAction<Conversation[]>>;
  setDemoRatings: Dispatch<SetStateAction<RatingRecord[]>>;
  setReports: Dispatch<SetStateAction<ReportRecord[]>>;
  setCloudMessagesMap: Dispatch<SetStateAction<Record<string, ChatMessage[]>>>;
  showToast: ShowToastFn;
}

export function useMarketplaceActions(deps: UseMarketplaceActionsDeps) {
  const {
    isCloudMode,
    firebaseUser,
    currentUserId,
    profile,
    privateContact,
    conversations,
    ratingGateAllowed,
    setProfile,
    setDemoListings,
    setDemoConversations,
    setDemoRatings,
    setReports,
    setCloudMessagesMap,
    showToast,
  } = deps;

  const subscribeToConversationMessages = useCallback(
    (conversationId: string) => {
      if (!isCloudMode || conversationId.startsWith('seed-')) {
        return () => {};
      }
      const path = `conversations/${conversationId}/messages`;
      const q = query(collection(db, 'conversations', conversationId, 'messages'), limit(60));
      return onSnapshot(
        q,
        (snap) => {
          const msgs: ChatMessage[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                senderId: String(data.senderId),
                senderName: String(data.senderName),
                text: String(data.text),
                messageType: (data.messageType as ChatMessage['messageType']) || 'text',
                createdAt: toIso(data.createdAt),
              };
            })
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
          setCloudMessagesMap((prev) => ({ ...prev, [conversationId]: msgs }));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, path)
      );
    },
    [isCloudMode, setCloudMessagesMap]
  );

  const createListing = useCallback(
    async (draft: ListingDraftInput): Promise<{ ok: boolean; error?: string; id?: string }> => {
      if (!ratingGateAllowed) {
        return {
          ok: false,
          error: 'يجب تقييم العملية السابقة المؤكدة قبل نشر إعلان جديد.',
        };
      }
      if (draft.kind === 'empty_return' && !canUserPostEmptyReturn(profile.role)) {
        return {
          ok: false,
          error:
            'نشر رحلات «الروتور فارغ» مخصّص حصرياً للسائقين. يمكنك نشر طلب نقل بضاعة وسيصل للسائقين العائدين على مسارك.',
        };
      }
      const check = validateListingInput(draft);
      if (!check.valid) return { ok: false, error: check.error };

      const nowIso = new Date().toISOString();
      const basePayload = {
        ownerId: currentUserId,
        ownerName: profile.displayName,
        ownerVerified: profile.isVerified,
        ownerVip: hasActiveVipTier(profile.vipStatus),
        ownerRating: profile.ratingAvg || 5,
        kind: draft.kind,
        title: draft.title.trim(),
        description: draft.description.trim(),
        originWilayaCode: draft.originWilayaCode,
        originCommune: (draft.originCommune || '').trim(),
        destinationWilayaCode: draft.destinationWilayaCode,
        destinationCommune: (draft.destinationCommune || '').trim(),
        truckType: draft.truckType,
        weightTons: Number(draft.weightTons),
        needsLoaders: Boolean(draft.needsLoaders),
        suggestedPriceDzd: draft.suggestedPriceDzd ? Number(draft.suggestedPriceDzd) : 0,
        departureDate: draft.departureDate,
        status: 'open' as const,
        visibility: 'public' as const,
        offersCount: 0,
      };

      if (isCloudMode && firebaseUser) {
        try {
          const ref = await addDoc(collection(db, 'listings'), {
            ...basePayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          showToast('تم نشر إعلانك بنجاح وإشعار الناقلين القريبين من ولايتك.', 'success');
          return { ok: true, id: ref.id };
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'listings');
        }
      }

      const newId = `local-listing-${Date.now()}`;
      const localItem: Listing = {
        id: newId,
        ...basePayload,
        suggestedPriceDzd: basePayload.suggestedPriceDzd || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setDemoListings((prev) => [localItem, ...prev]);
      showToast('تم نشر إعلانك بنجاح! يظهر الآن لأصحاب الشاحنات القريبين من موقعك.', 'success');
      return { ok: true, id: newId };
    },
    [
      ratingGateAllowed,
      currentUserId,
      profile,
      isCloudMode,
      firebaseUser,
      setDemoListings,
      showToast,
    ]
  );

  const submitOffer = useCallback(
    async (
      listing: Listing,
      proposedPriceDzd: number,
      availabilityNote: string
    ): Promise<{ ok: boolean; error?: string; conversationId?: string }> => {
      if (!ratingGateAllowed) {
        return {
          ok: false,
          error: 'يجب تقييم العملية السابقة المؤكدة قبل تقديم عرض جديد.',
        };
      }
      const check = validateOfferInput(proposedPriceDzd, availabilityNote);
      if (!check.valid) return { ok: false, error: check.error };

      const existing = conversations.find(
        (c) => c.listingId === listing.id && c.participantIds.includes(currentUserId)
      );
      if (existing) {
        return { ok: true, conversationId: existing.id };
      }

      const offerText = `عرض بقيمة ${new Intl.NumberFormat('fr-DZ').format(proposedPriceDzd)} دج${
        availabilityNote.trim() ? ` — ${availabilityNote.trim()}` : ''
      }`;
      const nowIso = new Date().toISOString();

      if (isCloudMode && firebaseUser && !listing.isDemoSeed) {
        try {
          const convRef = doc(collection(db, 'conversations'));
          const msgRef = doc(collection(db, 'conversations', convRef.id, 'messages'));
          const batch = writeBatch(db);
          batch.set(convRef, {
            listingId: listing.id,
            listingTitle: listing.title.slice(0, 100),
            listingKind: listing.kind,
            ownerId: listing.ownerId,
            ownerName: listing.ownerName.slice(0, 60),
            bidderId: currentUserId,
            bidderName: profile.displayName.slice(0, 60),
            participantIds: [listing.ownerId, currentUserId],
            proposedPriceDzd,
            availabilityNote: availabilityNote.trim().slice(0, 200),
            dealStatus: 'negotiating',
            ownerRated: false,
            bidderRated: false,
            lastMessageText: offerText.slice(0, 300),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(msgRef, {
            senderId: currentUserId,
            senderName: profile.displayName.slice(0, 60),
            text: offerText.slice(0, 500),
            messageType: 'offer',
            createdAt: serverTimestamp(),
          });
          batch.update(doc(db, 'listings', listing.id), {
            offersCount: increment(1),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          showToast('تم إرسال عرضك الخاص وفتح محادثة آمنة (رقمك ما يزال مخفياً).', 'success');
          return { ok: true, conversationId: convRef.id };
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'conversations');
        }
      }

      const convId = `local-conv-${Date.now()}`;
      const newConv: Conversation = {
        id: convId,
        listingId: listing.id,
        listingTitle: listing.title,
        listingKind: listing.kind,
        ownerId: listing.ownerId,
        ownerName: listing.ownerName,
        bidderId: currentUserId,
        bidderName: profile.displayName,
        participantIds: [listing.ownerId, currentUserId],
        proposedPriceDzd,
        availabilityNote: availabilityNote.trim(),
        dealStatus: 'negotiating',
        ownerRated: false,
        bidderRated: false,
        lastMessageText: offerText,
        createdAt: nowIso,
        updatedAt: nowIso,
        messages: [
          {
            id: `msg-${Date.now()}`,
            senderId: currentUserId,
            senderName: profile.displayName,
            text: offerText,
            messageType: 'offer',
            createdAt: nowIso,
          },
          {
            id: `msg-${Date.now() + 1}`,
            senderId: listing.ownerId,
            senderName: listing.ownerName,
            text: 'وصلنا عرضك داخل Transport Dz. يمكنك مشاركة رقم هاتفك أو تأكيد الاتفاق هنا بأمان.',
            messageType: 'text',
            createdAt: nowIso,
          },
        ],
      };

      setDemoConversations((prev) => [newConv, ...prev]);
      setDemoListings((prev) =>
        prev.map((l) => (l.id === listing.id ? { ...l, offersCount: l.offersCount + 1 } : l))
      );
      showToast('تم إرسال عرضك الخاص وفتح دردشة آمنة داخل التطبيق.', 'success');
      return { ok: true, conversationId: convId };
    },
    [
      ratingGateAllowed,
      conversations,
      currentUserId,
      profile.displayName,
      isCloudMode,
      firebaseUser,
      setDemoConversations,
      setDemoListings,
      showToast,
    ]
  );

  const sendMessage = useCallback(
    async (conversation: Conversation, rawText: string) => {
      const text = rawText.trim().slice(0, 500);
      if (!text) return;

      const nowIso = new Date().toISOString();
      if (
        isCloudMode &&
        firebaseUser &&
        !conversation.id.startsWith('local-') &&
        !conversation.id.startsWith('seed-')
      ) {
        try {
          const msgRef = doc(collection(db, 'conversations', conversation.id, 'messages'));
          const batch = writeBatch(db);
          batch.set(msgRef, {
            senderId: currentUserId,
            senderName: profile.displayName.slice(0, 60),
            text,
            messageType: 'text',
            createdAt: serverTimestamp(),
          });
          batch.update(doc(db, 'conversations', conversation.id), {
            lastMessageText: text.slice(0, 300),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          return;
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.CREATE,
            `conversations/${conversation.id}/messages`
          );
        }
      }

      const newMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        senderId: currentUserId,
        senderName: profile.displayName,
        text,
        messageType: 'text',
        createdAt: nowIso,
      };
      setDemoConversations((prev) =>
        prev.map((c) =>
          c.id === conversation.id
            ? {
                ...c,
                lastMessageText: text,
                updatedAt: nowIso,
                messages: [...(c.messages || []), newMsg],
              }
            : c
        )
      );
    },
    [currentUserId, profile.displayName, isCloudMode, firebaseUser, setDemoConversations]
  );

  const sharePhoneInConversation = useCallback(
    async (conversation: Conversation) => {
      const phone = privateContact.phone.trim();
      if (!validatePhoneInput(phone)) {
        showToast('يرجى حفظ رقم هاتف صالح في ملفك الشخصي أولاً قبل مشاركته.', 'warning');
        return;
      }
      const isOwner = conversation.ownerId === currentUserId;
      const nowIso = new Date().toISOString();
      const partnerDemoPhone = '0661 73 45 20';

      if (
        isCloudMode &&
        firebaseUser &&
        !conversation.id.startsWith('local-') &&
        !conversation.id.startsWith('seed-')
      ) {
        try {
          const field = isOwner ? 'ownerSharedPhone' : 'bidderSharedPhone';
          await updateDoc(doc(db, 'conversations', conversation.id), {
            [field]: phone,
            lastMessageText: `قام ${profile.displayName} بمشاركة رقم هاتفه للتواصل المباشر.`,
            updatedAt: serverTimestamp(),
          });
          showToast('تمت مشاركة رقم هاتفك حصرياً داخل هذه المحادثة الخاصة.', 'success');
          return;
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `conversations/${conversation.id}`);
        }
      }

      const sysMsg: ChatMessage = {
        id: `sys-phone-${Date.now()}`,
        senderId: currentUserId,
        senderName: 'نظام الحماية',
        text: 'تم تفعيل مشاركة الهاتف بموافقة الطرفين للتواصل المباشر خارج التطبيق.',
        messageType: 'system',
        createdAt: nowIso,
      };

      setDemoConversations((prev) =>
        prev.map((c) =>
          c.id === conversation.id
            ? {
                ...c,
                ownerSharedPhone: isOwner ? phone : c.ownerSharedPhone || partnerDemoPhone,
                bidderSharedPhone: isOwner ? c.bidderSharedPhone || partnerDemoPhone : phone,
                lastMessageText: 'تمت مشاركة رقم الهاتف بموافقة الطرفين.',
                updatedAt: nowIso,
                messages: [...(c.messages || []), sysMsg],
              }
            : c
        )
      );
      showToast('تم كشف رقم الهاتف بأمان داخل هذه المحادثة فقط.', 'success');
    },
    [
      privateContact.phone,
      currentUserId,
      profile.displayName,
      isCloudMode,
      firebaseUser,
      setDemoConversations,
      showToast,
    ]
  );

  const confirmDeal = useCallback(
    async (conversation: Conversation) => {
      const nowIso = new Date().toISOString();
      const phone = privateContact.phone.trim();
      const isOwner = conversation.ownerId === currentUserId;

      if (
        isCloudMode &&
        firebaseUser &&
        !conversation.id.startsWith('local-') &&
        !conversation.id.startsWith('seed-')
      ) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'conversations', conversation.id), {
            dealStatus: 'confirmed',
            [isOwner ? 'ownerSharedPhone' : 'bidderSharedPhone']: phone,
            lastMessageText: 'تم تأكيد الاتفاق وإغلاق الإعلان تلقائياً — التقييم مطلوب بعد إتمام النقل.',
            updatedAt: serverTimestamp(),
          });
          if (isOwner && !conversation.listingId.startsWith('seed-')) {
            batch.update(doc(db, 'listings', conversation.listingId), {
              status: 'agreed',
              agreedPartnerId: conversation.bidderId,
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
          showToast(
            'تم تأكيد الاتفاق وإغلاق الإعلان تلقائياً! يرجى تقييم الطرف الآخر بعد إتمام الرحلة.',
            'success'
          );
          return;
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `conversations/${conversation.id}`);
        }
      }

      const sysMsg: ChatMessage = {
        id: `sys-deal-${Date.now()}`,
        senderId: currentUserId,
        senderName: 'نظام Transport Dz',
        text: 'تم تأكيد الاتفاق وإغلاق الإعلان تلقائياً لمنع المكالمات الإضافية. يجب تقييم الطرف الآخر لإتمام العملية وفتح الإعلانات الجديدة.',
        messageType: 'system',
        createdAt: nowIso,
      };

      setDemoConversations((prev) =>
        prev.map((c) =>
          c.id === conversation.id
            ? {
                ...c,
                dealStatus: 'confirmed',
                ownerSharedPhone: c.ownerSharedPhone || (isOwner ? phone : '0661 73 45 20'),
                bidderSharedPhone: c.bidderSharedPhone || (isOwner ? '0661 73 45 20' : phone),
                lastMessageText: 'تم تأكيد الاتفاق — بانتظار التقييم الإجباري.',
                updatedAt: nowIso,
                messages: [...(c.messages || []), sysMsg],
              }
            : c
        )
      );

      setDemoListings((prev) =>
        prev.map((l) =>
          l.id === conversation.listingId
            ? {
                ...l,
                status: 'agreed',
                agreedPartnerId: isOwner ? conversation.bidderId : conversation.ownerId,
              }
            : l
        )
      );

      showToast(
        'تم تأكيد الاتفاق وإغلاق الإعلان تلقائياً! سيُطلب منك التقييم قبل أي عملية جديدة.',
        'success'
      );
    },
    [
      privateContact.phone,
      currentUserId,
      isCloudMode,
      firebaseUser,
      setDemoConversations,
      setDemoListings,
      showToast,
    ]
  );

  const submitMandatoryRating = useCallback(
    async (
      conversation: Conversation,
      stars: number,
      comment: string,
      punctualityOk: boolean
    ): Promise<{ ok: boolean; error?: string }> => {
      const check = validateRatingInput(stars, comment);
      if (!check.valid) return { ok: false, error: check.error };

      const isOwner = conversation.ownerId === currentUserId;
      const toUserId = isOwner ? conversation.bidderId : conversation.ownerId;
      const nowIso = new Date().toISOString();

      if (
        isCloudMode &&
        firebaseUser &&
        !conversation.id.startsWith('local-') &&
        !conversation.id.startsWith('seed-')
      ) {
        try {
          const ratingRef = doc(collection(db, 'ratings'));
          const batch = writeBatch(db);
          batch.set(ratingRef, {
            conversationId: conversation.id,
            listingId: conversation.listingId,
            fromUserId: currentUserId,
            fromUserName: profile.displayName.slice(0, 60),
            toUserId,
            stars,
            comment: comment.trim().slice(0, 300),
            punctualityOk,
            visibility: 'public',
            createdAt: serverTimestamp(),
          });
          const nextOwnerRated = isOwner ? true : conversation.ownerRated;
          const nextBidderRated = !isOwner ? true : conversation.bidderRated;
          batch.update(doc(db, 'conversations', conversation.id), {
            ownerRated: nextOwnerRated,
            bidderRated: nextBidderRated,
            dealStatus: nextOwnerRated && nextBidderRated ? 'rated' : 'confirmed',
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          showToast('شكراً لتقييمك! تم فك القفل ويمكنك الآن النشر والتقديم بحرية.', 'success');
          return { ok: true };
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'ratings');
        }
      }

      const newRating: RatingRecord = {
        id: `rat-${Date.now()}`,
        conversationId: conversation.id,
        listingId: conversation.listingId,
        fromUserId: currentUserId,
        fromUserName: profile.displayName,
        toUserId,
        stars,
        comment: comment.trim(),
        punctualityOk,
        visibility: 'public',
        createdAt: nowIso,
      };

      setDemoRatings((prev) => [newRating, ...prev]);
      setDemoConversations((prev) =>
        prev.map((c) => {
          if (c.id !== conversation.id) return c;
          const nextOwnerRated = isOwner ? true : c.ownerRated;
          const nextBidderRated = !isOwner ? true : c.bidderRated;
          return {
            ...c,
            ownerRated: nextOwnerRated,
            bidderRated: nextBidderRated,
            dealStatus: 'rated',
            lastMessageText: `تم إرسال التقييم (${stars}/5 نجوم) وإغلاق العملية بنجاح.`,
            updatedAt: nowIso,
          };
        })
      );

      setProfile((prev) => {
        const nextStats = computeUpdatedRating(prev.ratingAvg, prev.ratingCount, stars);
        return {
          ...prev,
          completedTrips: prev.completedTrips + 1,
          ratingAvg: nextStats.ratingAvg,
          ratingCount: nextStats.ratingCount,
        };
      });

      showToast('تم حفظ التقييم بنجاح! حسابك الآن مفتوح لنشر وتلقي عروض جديدة.', 'success');
      return { ok: true };
    },
    [
      currentUserId,
      profile.displayName,
      isCloudMode,
      firebaseUser,
      setDemoRatings,
      setDemoConversations,
      setProfile,
      showToast,
    ]
  );

  const cancelDealWithReason = useCallback(
    async (conversation: Conversation, reason: string): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = reason.trim();
      if (trimmed.length < 5) {
        return { ok: false, error: 'يرجى توضيح سبب إلغاء الاتفاق (5 أحرف على الأقل).' };
      }
      const nowIso = new Date().toISOString();

      if (
        isCloudMode &&
        firebaseUser &&
        !conversation.id.startsWith('local-') &&
        !conversation.id.startsWith('seed-')
      ) {
        try {
          await updateDoc(doc(db, 'conversations', conversation.id), {
            dealStatus: 'cancelled',
            cancelReason: trimmed.slice(0, 240),
            lastMessageText: `تم إلغاء الاتفاق: ${trimmed.slice(0, 120)}`,
            updatedAt: serverTimestamp(),
          });
          showToast('تم تسجيل إلغاء الاتفاق مع السبب وفك قفل الحساب.', 'info');
          return { ok: true };
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `conversations/${conversation.id}`);
        }
      }

      setDemoConversations((prev) =>
        prev.map((c) =>
          c.id === conversation.id
            ? {
                ...c,
                dealStatus: 'cancelled',
                cancelReason: trimmed,
                lastMessageText: `تم إلغاء الاتفاق: ${trimmed}`,
                updatedAt: nowIso,
              }
            : c
        )
      );
      setDemoListings((prev) =>
        prev.map((l) => (l.id === conversation.listingId ? { ...l, status: 'open' } : l))
      );
      showToast('تم إلغاء الاتفاق وتوثيق السبب، ويمكنك الآن النشر مجدداً.', 'info');
      return { ok: true };
    },
    [isCloudMode, firebaseUser, setDemoConversations, setDemoListings, showToast]
  );

  const submitReport = useCallback(
    async (
      listing: Listing,
      reason: ReportReason,
      details: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = details.trim();
      if (trimmed.length < 5 || trimmed.length > 400) {
        return { ok: false, error: 'يرجى كتابة تفاصيل التبليغ (5 إلى 400 حرف).' };
      }

      if (isCloudMode && firebaseUser && !listing.isDemoSeed) {
        try {
          await addDoc(collection(db, 'reports'), {
            reporterId: currentUserId,
            targetListingId: listing.id,
            targetUserId: listing.ownerId,
            reason,
            details: trimmed,
            createdAt: serverTimestamp(),
          });
          showToast('تم استلام تبليغك بسرية تامة لمراجعة القائمة السوداء.', 'info');
          return { ok: true };
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'reports');
        }
      }

      const rec: ReportRecord = {
        id: `rep-${Date.now()}`,
        reporterId: currentUserId,
        targetListingId: listing.id,
        targetUserId: listing.ownerId,
        reason,
        details: trimmed,
        createdAt: new Date().toISOString(),
      };
      setReports((prev) => [rec, ...prev]);
      showToast('تم تسجيل التبليغ بنجاح للحفاظ على مصداقية المنصة.', 'info');
      return { ok: true };
    },
    [currentUserId, isCloudMode, firebaseUser, setReports, showToast]
  );

  return {
    subscribeToConversationMessages,
    createListing,
    submitOffer,
    sendMessage,
    sharePhoneInConversation,
    confirmDeal,
    submitMandatoryRating,
    cancelDealWithReason,
    submitReport,
  };
}
