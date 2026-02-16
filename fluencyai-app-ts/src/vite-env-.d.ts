declare global {
  interface Window {
    api: {
      aiReply: (payload: {
        language: "es" | "en" | "zh";
        messages: { role: "user" | "assistant"; content: string }[];
      }) => Promise<{ text: string }>;

      ttsSpeak: (payload: {
        language: "es" | "en" | "zh";
        text: string;
        voice?: string;
      }) => Promise<{ mimeType: string; audioBase64: string }>;
    };
  }
}

export {};
