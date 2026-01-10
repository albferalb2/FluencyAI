import { doc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from "firebase/firestore";
import { db } from "./firebaseConfig";
import type { AppLanguage } from "../types/language";

export type TutorProgress = {
  language: AppLanguage;
  level: number;
  bestScore: number;
  lastScore: number;
  attempts: number;
  updatedAt?: any;
};

function tutorDocRef(uid: string, lang: AppLanguage) {
  return doc(db, "users", uid, "tutor", lang);
}

export function listenTutorProgress(
  uid: string,
  lang: AppLanguage,
  onChange: (p: TutorProgress) => void,
  onError?: (e: unknown) => void
): Unsubscribe {
  const ref = tutorDocRef(uid, lang);

  return onSnapshot(
    ref,
    (snap) => {
      const data = (snap.data() as any) ?? {};

      onChange({
        language: lang,
        level: data.level ?? 1,
        bestScore: data.bestScore ?? 0,
        lastScore: data.lastScore ?? 0,
        attempts: data.attempts ?? 0,
        updatedAt: data.updatedAt,
      });
    },
    (err) => onError?.(err)
  );
}

export async function saveTutorProgress(
  uid: string,
  lang: AppLanguage,
  payload: Partial<TutorProgress>
) {
  const ref = tutorDocRef(uid, lang);

  await setDoc(
    ref,
    {
      language: lang,
      ...payload,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
