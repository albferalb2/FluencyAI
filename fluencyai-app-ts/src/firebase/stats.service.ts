import {
  collection,
  doc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebaseConfig";
import type { AppLanguage } from "../types/language";

export type StatsDoc = {
  language: AppLanguage;
  timeSpentSeconds?: number;
  sessionsCount?: number;
  vocabCount?: number;
  currentLevel?: number;
  updatedAt?: any;
  lastSessionAt?: any;
};

function statsDocRef(uid: string, lang: AppLanguage) {
  return doc(db, "users", uid, "stats", lang);
}

export async function startLanguageSession(uid: string, lang: AppLanguage) {
  const ref = statsDocRef(uid, lang);
  await setDoc(
    ref,
    {
      language: lang,
      sessionsCount: increment(1),
      lastSessionAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function addLanguageTime(uid: string, lang: AppLanguage, deltaSeconds: number) {
  if (!deltaSeconds || deltaSeconds <= 0) return;

  const ref = statsDocRef(uid, lang);
  await setDoc(
    ref,
    {
      language: lang,
      timeSpentSeconds: increment(deltaSeconds),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function setVocabCount(uid: string, lang: AppLanguage, count: number) {
  const ref = statsDocRef(uid, lang);
  await setDoc(
    ref,
    {
      language: lang,
      vocabCount: count,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function setCurrentLevel(uid: string, lang: AppLanguage, level: number) {
  const ref = statsDocRef(uid, lang);
  await setDoc(
    ref,
    {
      language: lang,
      currentLevel: level,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function listenAllUserStats(
  uid: string,
  onChange: (byLang: Partial<Record<AppLanguage, StatsDoc>>) => void,
  onError?: (e: unknown) => void
): Unsubscribe {
  const colRef = collection(db, "users", uid, "stats");

  return onSnapshot(
    colRef,
    (snap) => {
      const map: Partial<Record<AppLanguage, StatsDoc>> = {};
      for (const d of snap.docs) {
        const data = d.data() as any;
        const lang = data.language as AppLanguage;
        if (!lang) continue;

        map[lang] = {
          language: lang,
          timeSpentSeconds: data.timeSpentSeconds ?? 0,
          sessionsCount: data.sessionsCount ?? 0,
          vocabCount: data.vocabCount ?? 0,
          currentLevel: data.currentLevel ?? 1,
          updatedAt: data.updatedAt,
          lastSessionAt: data.lastSessionAt,
        };
      }
      onChange(map);
    },
    (err) => onError?.(err)
  );
}
