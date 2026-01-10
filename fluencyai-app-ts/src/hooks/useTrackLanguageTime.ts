import { useEffect, useRef } from "react";
import type { AppLanguage } from "../types/language";
import { auth } from "../firebase/firebaseConfig";
import { addLanguageTime, startLanguageSession } from "../firebase/stats.service";

export function useTrackLanguageTime(activeLanguage: AppLanguage, flushEveryMs = 15000) {
  const startMsRef = useRef<number>(Date.now());

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    startLanguageSession(user.uid, activeLanguage).catch(console.error);

    startMsRef.current = Date.now();

    const flush = async () => {
      const now = Date.now();
      const deltaSec = Math.floor((now - startMsRef.current) / 1000);
      if (deltaSec <= 0) return;

      startMsRef.current = now;
      try {
        await addLanguageTime(user.uid, activeLanguage, deltaSec);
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
