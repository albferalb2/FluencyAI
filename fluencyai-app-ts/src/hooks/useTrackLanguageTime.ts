import { useEffect, useRef } from "react";
import type { AppLanguage } from "../types/language";
import { auth } from "../firebase/firebaseConfig";
import { addLanguageTime, startLanguageSession } from "../firebase/stats.service";

export function useTrackLanguageTime(activeLanguage: AppLanguage, flushEveryMs = 15000) {
  const startMsRef = useRef<number>(Date.now());

  useEffect(() => {
    startMsRef.current = Date.now();

    const initialUser = auth.currentUser;
    if (!initialUser) return;

    startLanguageSession(initialUser.uid, activeLanguage).catch(console.error);

    const flush = async () => {
      const currentUser = auth.currentUser;
      if (!currentUser) return;

      const now = Date.now();
      const deltaSec = Math.floor((now - startMsRef.current) / 1000);
      if (deltaSec <= 0) return;

      startMsRef.current = now;

      try {
        await addLanguageTime(currentUser.uid, activeLanguage, deltaSec);
      } catch (e) {
        console.error("addLanguageTime error:", e);
      }
    };

    const interval = window.setInterval(() => {
      flush();
    }, flushEveryMs);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };

    window.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", flush);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", flush);

      flush();
    };
  }, [activeLanguage, flushEveryMs]);
}
