// KI-Stimmen (Microsoft Azure Speech, Gratis-Tarif F0). Audio wird pro Absatz einmal erzeugt und in Supabase Storage gespeichert.
export const KI_STIMMEN = [
  { id: "de-DE-KatjaNeural", name: "Katja" },
  { id: "de-DE-SeraphinaMultilingualNeural", name: "Seraphina" },
  { id: "de-DE-ConradNeural", name: "Conrad" },
  { id: "de-DE-FlorianMultilingualNeural", name: "Florian" },
] as const;

export const KI_STANDARD = KI_STIMMEN[0].id;
export const istKiStimme = (id: string) => KI_STIMMEN.some((s) => s.id === id);
