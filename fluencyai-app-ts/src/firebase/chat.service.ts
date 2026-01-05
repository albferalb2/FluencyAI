import { auth, db } from "./firebaseConfig";
import {
  addDoc,
  collection,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  type Unsubscribe,
} from "firebase/firestore";

export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
  createdAt?: any;
};

function requireUser() {
  const user = auth.currentUser;
  if (!user) throw new Error("No hay usuario autenticado.");
  return user;
}

export function listenChatMessages(chatId: string, cb: (msgs: ChatMessage[]) => void): Unsubscribe {
  const user = requireUser();
  const colRef = collection(db, "users", user.uid, "chats", chatId, "messages");
  const q = query(colRef, orderBy("createdAt", "asc"));

  return onSnapshot(q, (snap) => {
    const msgs: ChatMessage[] = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as any),
    }));
    cb(msgs);
  });
}

export async function addChatMessage(chatId: string, role: ChatRole, text: string) {
  const user = requireUser();
  const colRef = collection(db, "users", user.uid, "chats", chatId, "messages");

  await addDoc(colRef, {
    role,
    text,
    createdAt: serverTimestamp(),
  });
}
