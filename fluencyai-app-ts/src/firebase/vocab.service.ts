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
  translationEs?: string; // ✅ NUEVO
  pinyin?: string;        // ✅ NUEVO
  createdAt?: any;
};

type VocabUpsert = {
  text: string;
  translationEs?: string;
  pinyin?: string;
};

function makeDocId(language: AppLanguage, word: string) {
  const normalized = word
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[\/\\#?]/g, "_");
  return `${language}_${normalized}`.slice(0, 150);
}

// ✅ helper: elimina campos undefined para Firestore
function clean<T extends Record<string, any>>(obj: T): Partial<T> {
  const out: any = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export function listenUserVocab(
  uid: string,
  language: AppLanguage,
  onChange: (items: VocabDoc[]) => void,
  onError?: (e: unknown) => void
): Unsubscribe {
  const colRef = collection(db, "users", uid, "vocab");

  // ✅ nuevo primero
  // (si Firestore te pide índice, te saldrá un link para crearlo 1 sola vez)
  const q = query(
    colRef,
    where("language", "==", language),
    orderBy("createdAt", "desc")
  );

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
          translationEs: data.translationEs, // ✅
          pinyin: data.pinyin,               // ✅
          createdAt: data.createdAt,
        };
      });
      onChange(items);
    },
    (err) => onError?.(err)
  );
}

export async function upsertWord(
  uid: string,
  language: AppLanguage,
  text: string,
  source: "manual" | "ai",
  translationEs?: string,
  pinyin?: string
) {
  const word = text.trim();
  if (!word) return;

  const id = makeDocId(language, word);
  const ref = doc(db, "users", uid, "vocab", id);

  const payload = clean({
    text: word,
    language,
    source,
    translationEs,
    pinyin,
    createdAt: serverTimestamp(),
  });

  await setDoc(ref, payload, { merge: true });
}

// ✅ Para ES/EN (y también sirve para ZH si quisieras)
export async function upsertManyWords(
  uid: string,
  language: AppLanguage,
  words: VocabUpsert[],
  source: "manual" | "ai"
) {
  const batch = writeBatch(db);

  for (const w of words) {
    const word = (w.text ?? "").trim();
    if (!word) continue;

    const id = makeDocId(language, word);
    const ref = doc(db, "users", uid, "vocab", id);

    const payload = clean({
      text: word,
      language,
      source,
      translationEs: w.translationEs,
      pinyin: w.pinyin,
      createdAt: serverTimestamp(),
    });

    batch.set(ref, payload, { merge: true });
  }

  await batch.commit();
}

// ✅ Para CHINO (mismo formato pero lo dejo separado por claridad)
export async function upsertManyWordsWithPinyin(
  uid: string,
  language: AppLanguage,
  words: VocabUpsert[],
  source: "manual" | "ai"
) {
  // Internamente hace lo mismo, pero así tu import queda claro en el Tab
  return upsertManyWords(uid, language, words, source);
}

export async function deleteWord(uid: string, docId: string) {
  const ref = doc(db, "users", uid, "vocab", docId);
  await deleteDoc(ref);
}
