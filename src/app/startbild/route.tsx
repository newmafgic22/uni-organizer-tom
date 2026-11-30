import { ImageResponse } from "next/og";
import { AppSymbol } from "@/lib/appIcon";

// Startbild für iPhone/iPad (Home-Bildschirm-App): Symbol und Name auf ruhigem Hintergrund
export function GET(req: Request) {
  const u = new URL(req.url);
  const w = Math.min(Math.max(Number(u.searchParams.get("w")) || 1170, 320), 2800);
  const h = Math.min(Math.max(Number(u.searchParams.get("h")) || 2532, 320), 2800);
  const dunkel = u.searchParams.get("d") === "1";
  const m = Math.min(w, h);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: m * 0.05,
          background: dunkel ? "#0e1017" : "#f6f7f9",
        }}
      >
        <AppSymbol groesse={Math.round(m * 0.26)} rund={Math.round(m * 0.06)} />
        <div style={{ fontSize: Math.round(m * 0.055), fontWeight: 700, color: dunkel ? "#eef0f4" : "#171a24", letterSpacing: -1 }}>Uni-Organizer</div>
      </div>
    ),
    { width: w, height: h, headers: { "cache-control": "public, max-age=31536000, immutable" } },
  );
}
