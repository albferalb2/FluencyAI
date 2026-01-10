import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebaseConfig";
import type { AppLanguage } from "../types/language";

type UsedDoc = {
  words: string[];
  updatedAt?: any;
};

function ref(uid: string, lang: AppLanguage) {
  return doc(db, "users", uid, "tutorUsed", lang);
}

export async function getUsedTutorWords(uid: string, lang: AppLanguage): Promise<Set<string>> {
  const snap = await getDoc(ref(uid, lang));
  const data = (snap.data() as UsedDoc | undefined) ?? { words: [] };
  const words = (data.words ?? []).map((w) => String(w).trim().toLowerCase()).filter(Boolean);
  return new Set(words);
}

export async function addUsedTutorWords(uid: string, lang: AppLanguage, words: string[]) {
  const used = await getUsedTutorWords(uid, lang);

  for (const w of words) {
    const key = String(w).trim().toLowerCase();
    if (key) used.add(key);
  }

  await setDoc(
    ref(uid, lang),
    {
      words: Array.from(used),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
