/**
 * Profile & Automatic KYC Domain Actions:
 * - Current wilaya radar updates
 * - User profile & private contact settings
 * - Saving Automatic KYC (CNI + Carte Grise) verification results
 * - Escalating borderline KYC cases to manual admin review
 */
import { Dispatch, SetStateAction, useCallback } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  AuditLogEntry,
  KycVerificationResponse,
  Listing,
  ManagedUser,
  TruckType,
  UserPrivateContact,
  UserPublicProfile,
  UserRole,
} from '../../types/marketplace';
import { validatePhoneInput } from '../../utils/logistics';
import { ShowToastFn } from './storage';

interface UseKycActionsDeps {
  isCloudMode: boolean;
  firebaseUser: FirebaseUser | null;
  currentUserId: string;
  profile: UserPublicProfile;
  privateContact: UserPrivateContact;
  setProfile: Dispatch<SetStateAction<UserPublicProfile>>;
  setPrivateContact: Dispatch<SetStateAction<UserPrivateContact>>;
  setDemoListings: Dispatch<SetStateAction<Listing[]>>;
  setDemoManagedUsers: Dispatch<SetStateAction<ManagedUser[]>>;
  appendAuditLog: (
    actionLabel: string,
    targetLabel: string,
    category: AuditLogEntry['category']
  ) => Promise<void>;
  showToast: ShowToastFn;
}

export function useKycActions(deps: UseKycActionsDeps) {
  const {
    isCloudMode,
    firebaseUser,
    currentUserId,
    profile,
    privateContact,
    setProfile,
    setPrivateContact,
    setDemoListings,
    setDemoManagedUsers,
    appendAuditLog,
    showToast,
  } = deps;

  const updateCurrentWilaya = useCallback(
    async (wilayaCode: string) => {
      setProfile((prev) => ({
        ...prev,
        currentWilayaCode: wilayaCode,
        updatedAt: new Date().toISOString(),
      }));
      if (isCloudMode && firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            currentWilayaCode: wilayaCode,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      }
    },
    [isCloudMode, firebaseUser, setProfile]
  );

  const updateProfileSettings = useCallback(
    async (updates: {
      displayName: string;
      role: UserRole;
      currentWilayaCode: string;
      truckType: TruckType;
      truckCapacityTons: number;
      truckPlatePrefix: string;
      phone: string;
      idDocReference?: string;
      requestVerification?: boolean;
    }) => {
      if (!validatePhoneInput(updates.phone)) {
        return {
          ok: false,
          error: 'رقم الهاتف غير صالح (يرجى إدخال رقم جزائري صحيح مثل 0550 12 34 56).',
        };
      }
      const nextStatus: UserPublicProfile['verificationStatus'] = updates.requestVerification
        ? 'pending'
        : profile.verificationStatus;

      const updatedPublic: UserPublicProfile = {
        ...profile,
        displayName: updates.displayName.trim().slice(0, 60),
        role: updates.role,
        currentWilayaCode: updates.currentWilayaCode,
        truckType: updates.truckType,
        truckCapacityTons: updates.truckCapacityTons,
        truckPlatePrefix: updates.truckPlatePrefix.trim().slice(0, 20),
        verificationStatus: nextStatus,
        updatedAt: new Date().toISOString(),
      };

      const updatedPrivate: UserPrivateContact = {
        uid: currentUserId,
        phone: updates.phone.trim(),
        email: firebaseUser?.email || privateContact.email || '',
        idDocReference: (updates.idDocReference || '').trim().slice(0, 80),
        updatedAt: new Date().toISOString(),
      };

      setProfile(updatedPublic);
      setPrivateContact(updatedPrivate);

      if (isCloudMode && firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await updateDoc(doc(db, 'users', uid), {
            displayName: updatedPublic.displayName,
            role: updatedPublic.role,
            currentWilayaCode: updatedPublic.currentWilayaCode,
            truckType: updatedPublic.truckType,
            truckCapacityTons: updatedPublic.truckCapacityTons,
            truckPlatePrefix: updatedPublic.truckPlatePrefix,
            verificationStatus: nextStatus,
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'users', uid, 'private', 'contact'), {
            uid,
            phone: updatedPrivate.phone,
            email: updatedPrivate.email || '',
            idDocReference: updatedPrivate.idDocReference || '',
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
        }
      }

      showToast(
        updates.requestVerification
          ? 'تم حفظ بياناتك وإرسال طلب توثيق الحساب للمراجعة الآمنة.'
          : 'تم تحديث ملفك الشخصي وإعدادات الخصوصية بنجاح.',
        'success'
      );
      return { ok: true };
    },
    [
      profile,
      privateContact.email,
      currentUserId,
      isCloudMode,
      firebaseUser,
      setProfile,
      setPrivateContact,
      showToast,
    ]
  );

  const completeAutoKycVerification = useCallback(
    async (payload: {
      displayName: string;
      role: UserRole;
      currentWilayaCode: string;
      truckPlatePrefix: string;
      result: KycVerificationResponse;
    }): Promise<{ ok: boolean; error?: string }> => {
      const nowIso = new Date().toISOString();
      const cleanName = payload.displayName.trim().slice(0, 60);
      const cleanPlate = payload.truckPlatePrefix.trim().slice(0, 20);
      const maskedRef = payload.result.maskedReference.slice(0, 80);

      setProfile((prev) => ({
        ...prev,
        displayName: cleanName || prev.displayName,
        role: payload.role,
        currentWilayaCode: payload.currentWilayaCode,
        truckPlatePrefix: cleanPlate || prev.truckPlatePrefix,
        isVerified: true,
        verificationStatus: 'verified',
        verificationMethod: payload.result.verificationMethod,
        kycScore: payload.result.score,
        kycReceipt: payload.result.receipt,
        updatedAt: nowIso,
      }));

      setPrivateContact((prev) => ({
        ...prev,
        idDocReference: maskedRef,
        updatedAt: nowIso,
      }));

      setDemoListings((prev) =>
        prev.map((l) => (l.ownerId === currentUserId ? { ...l, ownerVerified: true } : l))
      );

      setDemoManagedUsers((prev) => {
        const exists = prev.some((u) => u.uid === currentUserId);
        if (!exists) {
          return [
            {
              ...profile,
              displayName: cleanName || profile.displayName,
              role: payload.role,
              currentWilayaCode: payload.currentWilayaCode,
              isVerified: true,
              verificationStatus: 'verified',
              verificationMethod: payload.result.verificationMethod,
              kycScore: payload.result.score,
              docReferencePreview: maskedRef,
              updatedAt: nowIso,
            },
            ...prev,
          ];
        }
        return prev.map((u) =>
          u.uid === currentUserId
            ? {
                ...u,
                displayName: cleanName || u.displayName,
                role: payload.role,
                currentWilayaCode: payload.currentWilayaCode,
                isVerified: true,
                verificationStatus: 'verified',
                verificationMethod: payload.result.verificationMethod,
                kycScore: payload.result.score,
                docReferencePreview: maskedRef,
                updatedAt: nowIso,
              }
            : u
        );
      });

      if (isCloudMode && firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await updateDoc(doc(db, 'users', uid), {
            displayName: cleanName || profile.displayName,
            role: payload.role,
            currentWilayaCode: payload.currentWilayaCode,
            truckPlatePrefix: cleanPlate || profile.truckPlatePrefix || '',
            isVerified: true,
            verificationStatus: 'verified',
            verificationMethod: payload.result.verificationMethod,
            kycScore: payload.result.score,
            kycReceipt: payload.result.receipt || 'kyc_v1_verified_receipt',
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'users', uid, 'private', 'contact'), {
            uid,
            phone: privateContact.phone || '0550 00 00 00',
            email: firebaseUser.email || privateContact.email || '',
            idDocReference: maskedRef,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      }

      const methodLabel =
        payload.result.verificationMethod === 'auto_cni_cg'
          ? 'توثيق تلقائي فوري (بطاقة التعريف + الكارت غريز)'
          : 'توثيق تلقائي فوري (بطاقة التعريف الوطنية)';
      void appendAuditLog(methodLabel, `${cleanName || profile.displayName} (${maskedRef})`, 'user');
      showToast('تم توثيق حسابك تلقائياً وتفعيل شارة «حساب موثّق» بنجاح!', 'success');
      return { ok: true };
    },
    [
      currentUserId,
      profile,
      privateContact,
      isCloudMode,
      firebaseUser,
      setProfile,
      setPrivateContact,
      setDemoListings,
      setDemoManagedUsers,
      appendAuditLog,
      showToast,
    ]
  );

  const escalateKycManualReview = useCallback(
    async (payload: {
      displayName: string;
      role: UserRole;
      currentWilayaCode: string;
      truckPlatePrefix: string;
      maskedReference: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const nowIso = new Date().toISOString();
      const cleanName = payload.displayName.trim().slice(0, 60);
      const cleanRef = payload.maskedReference.trim().slice(0, 80);

      setProfile((prev) => ({
        ...prev,
        displayName: cleanName || prev.displayName,
        role: payload.role,
        currentWilayaCode: payload.currentWilayaCode,
        truckPlatePrefix: payload.truckPlatePrefix.trim().slice(0, 20),
        verificationStatus: 'pending',
        updatedAt: nowIso,
      }));
      setPrivateContact((prev) => ({
        ...prev,
        idDocReference: cleanRef,
        updatedAt: nowIso,
      }));

      if (isCloudMode && firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await updateDoc(doc(db, 'users', uid), {
            displayName: cleanName || profile.displayName,
            role: payload.role,
            currentWilayaCode: payload.currentWilayaCode,
            truckPlatePrefix: payload.truckPlatePrefix.trim().slice(0, 20),
            verificationStatus: 'pending',
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'users', uid, 'private', 'contact'), {
            uid,
            phone: privateContact.phone || '0550 00 00 00',
            email: firebaseUser.email || privateContact.email || '',
            idDocReference: cleanRef,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      }

      showToast('تم إرسال ملف التوثيق لفريق الإدارة للمراجعة السريعة.', 'info');
      return { ok: true };
    },
    [
      profile,
      privateContact,
      isCloudMode,
      firebaseUser,
      setProfile,
      setPrivateContact,
      showToast,
    ]
  );

  return {
    updateCurrentWilaya,
    updateProfileSettings,
    completeAutoKycVerification,
    escalateKycManualReview,
  };
}
