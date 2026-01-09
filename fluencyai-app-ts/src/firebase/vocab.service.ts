import {
  collection,
  doc,
  serverTimestamp,
  setDoc,
  writeBatch,
  onSnapshot,
  query,
  where,
  orderBy,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebaseConfig";
import type { AppLanguage } from "../types/language";
import { deleteDoc } from "firebase/firestore"; 

export type VocabDoc = {
  id: string;
  text: string;
  language: AppLanguage;
  source: "manual" | "ai";
  createdAt?: any;
};

function makeDocId(language: AppLanguage, word: string) {
  const normalized = word
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[\/\\#?]/g, "_"); 
  return `${language}_${normalized}`.slice(0, 150);
}

export function listenUserVocab(
  uid: string,
  language: AppLanguage,
  onChange: (items: VocabDoc[]) => void,
  onError?: (e: unknown) => void
): Unsubscribe {
  const colRef = collection(db, "users", uid, "vocab");

const q = query(colRef, where("language", "==", language));

  return onSnapshot(
    q,
    (snap) => {
      const items: VocabDoc[] = snap.docs.map((d) => {
        const data = d.data() as any;
        return {
          id: d.id,
          text: data.text,
          language: data.language,
          source: data.source,
          createdAt: data.createdAt,
        };
      });
      onChange(items);
    },
    (err) => onError?.(err)
  );
}

export async function upsertWord(uid: string, language: AppLanguage, text: string, source: "manual" | "ai") {
  const word = text.trim();
  if (!word) return;

  const id = makeDocId(language, word);
  const ref = doc(db, "users", uid, "vocab", id);

  await setDoc(
    ref,
    {
      text: word,
      language,
      source,
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function upsertManyWords(uid: string, language: AppLanguage, words: string[], source: "manual" | "ai") {
  const batch = writeBatch(db);

  for (const w of words) {
    const word = w.trim();
    if (!word) continue;

    const id = makeDocId(language, word);
    const ref = doc(db, "users", uid, "vocab", id);

    batch.set(
      ref,
      {
        text: word,
        language,
        source,
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  await batch.commit();
}
export async function deleteWord(uid: string, docId: string) {
  const ref = doc(db, "users", uid, "vocab", docId);
  await deleteDoc(ref);
}