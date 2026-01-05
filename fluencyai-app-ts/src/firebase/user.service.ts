import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseConfig";
import type { User } from "firebase/auth";
import type { AppLanguage } from "../types/language";

export async function saveUserProfile(user: User) {
  const ref = doc(db, "users", user.uid);

  await setDoc(
    ref,
    {
      uid: user.uid,
      email: user.email ?? null,
      displayName: user.displayName ?? null,
      photoURL: user.photoURL ?? null,
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function getUserProfile(uid: string) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as any) : null;
}

export async function setUserLanguage(uid: string, language: AppLanguage) {
  const ref = doc(db, "users", uid);
  await setDoc(
    ref,
    {
      activeLanguage: language,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
