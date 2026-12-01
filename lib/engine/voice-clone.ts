// Silke's AI voice: a HeyGen Voice instant clone made on 2026-11-14 from her own
// English recordings (voice test plus the December reel takes, about 2 minutes).
// The id is not a secret; the HeyGen key is (HEYGEN_API_KEY, server only).
export const SILKE_VOICE_ID = "7987ae58c5c449c3bf675c70d934b40e";

// Voices the studio offers. Silke's is live; Alexandra's and Corinna's are made the
// same way (about 2 minutes of natural speech each) and switched on as they arrive.
export type VoiceKey = "silke";
export const VOICES: Record<VoiceKey, { label: string; id: string; note: string }> = {
  silke: { label: "Silke", id: SILKE_VOICE_ID, note: "Cloned from Silke's recordings" },
};
export const VOICE_ROSTER: { name: string; ready: boolean; note: string }[] = [
  { name: "Silke", ready: true, note: "Trained on her own recordings. Ready to use." },
  { name: "Alexandra", ready: false, note: "Send about 2 minutes of natural speech (a voice note is fine) and it is added here." },
  { name: "Corinna", ready: false, note: "Send about 2 minutes of natural speech (a voice note is fine) and it is added here." },
];
export const MAX_CHARS = 1200;

export type Delivery = "calm" | "natural" | "lively";
export const DELIVERY: Record<Delivery, { label: string; boost: number; hint: string }> = {
  calm: { label: "Calm", boost: 0.4, hint: "Low and even, for slow, moody edits" },
  natural: { label: "Natural", boost: 0.7, hint: "A straight, easy read" },
  lively: { label: "Chatty", boost: 1, hint: "Like talking to a friend. How the December reel was voiced" },
};

export const VOICE_TIPS = [
  "Write it the way you would tell a friend. A throwaway aside lands better than a big setup: “ideally with a martini in it”.",
  "Commas keep it flowing. Save full stops for where you really want a beat, or it starts to sound like a performance.",
  "Keep it short, around 15 words a slide. The December reel is 90 words in about 30 seconds.",
  "Write the whole reel as one piece and generate it in one go. One take flows better than lines stitched together.",
];
