/// <reference types="vite/client" />

export {};

declare global {
  interface Window {
    api: {
      aiReply: (payload: {
        language: "es" | "en" | "zh";
        messages: { role: "user" | "assistant"; content: string }[];
      }) => Promise<{ text: string }>;
    };
  }
}
