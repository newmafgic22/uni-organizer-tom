import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient, requireUser } from "@/lib/supabase/server";
import { istKiStimme } from "@/lib/kiStimmen";

// Vorlesen mit KI-Stimme: Text → MP3 über Azure Speech (Ressource "uni-organizer-sprache", F0, Germany West Central). Jeder Absatz wird nur einmal erzeugt und dann aus Supabase Storage geladen,
// damit das Gratis-Kontingent (0,5 Mio. Zeichen/Monat) reicht.

const BUCKET = "vorlesen";
const KEY = process.env.AZURE_SPEECH_KEY?.trim().replace(/^["']|["']$/g, "");
const REGION = (process.env.AZURE_SPEECH_REGION || "germanywestcentral").trim().toLowerCase().replace(/\s+/g, "");

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export async function GET() {
  // Länge des Schlüssels nur zur Fehlersuche (Azure-Schlüssel haben 32 oder 84 Zeichen), nie der Schlüssel selbst
  return NextResponse.json({ ki: Boolean(KEY), laenge: KEY?.length ?? 0, region: REGION });
}

function mp3(daten: ArrayBuffer | Uint8Array) {
  return new NextResponse(daten as BodyInit, {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=31536000, immutable" },
  });
}

export async function POST(req: Request) {
  const { user } = await requireUser();
  if (!user) return NextResponse.json({ fehler: "nicht angemeldet" }, { status: 401 });
  if (!KEY) return NextResponse.json({ fehler: "keine KI-Stimme eingerichtet" }, { status: 503 });

  const { text, stimme } = (await req.json().catch(() => ({}))) as { text?: string; stimme?: string };
  if (!text || typeof text !== "string" || text.length > 3000 || !stimme || !istKiStimme(stimme)) {
    return NextResponse.json({ fehler: "ungültig" }, { status: 400 });
  }

  const pfad = `${stimme}/${createHash("sha256").update(text).digest("hex").slice(0, 40)}.mp3`;
  const admin = createAdminClient();
  const gespeichert = await admin.storage.from(BUCKET).download(pfad);
  if (gespeichert.data) return mp3(new Uint8Array(await gespeichert.data.arrayBuffer()));

  const ssml =
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="de-DE">` +
    `<voice name="${stimme}"><lang xml:lang="de-DE">${xml(text)}</lang></voice></speak>`;
  const antwort = await fetch(`https://${REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": KEY,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "uni-organizer",
    },
    body: ssml,
  });
  if (!antwort.ok) {
    // 429 = Gratis-Limit (pro Minute oder Monat) erreicht → Browser nimmt die Gerätestimme
    return NextResponse.json({ fehler: `Azure ${antwort.status}` }, { status: antwort.status === 429 ? 429 : 502 });
  }
  const audio = new Uint8Array(await antwort.arrayBuffer());

  let hoch = await admin.storage.from(BUCKET).upload(pfad, audio, { contentType: "audio/mpeg", upsert: true });
  if (hoch.error && /bucket/i.test(hoch.error.message)) {
    await admin.storage.createBucket(BUCKET, { public: false });
    hoch = await admin.storage.from(BUCKET).upload(pfad, audio, { contentType: "audio/mpeg", upsert: true });
  }
  return mp3(audio);
}
