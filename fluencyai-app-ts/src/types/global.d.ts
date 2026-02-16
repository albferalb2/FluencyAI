export {};

declare global {
  interface Window {
    api: {
      aiReply: (payload: any) => Promise<{ text: string }>;
      ttsSpeak: (payload: {
        language: string;
        text: string;
        voice?: string;
      }) => Promise<{ audioBase64: string; mimeType: string }>;
    };
  }
}
