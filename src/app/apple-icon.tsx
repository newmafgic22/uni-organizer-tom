import { ImageResponse } from "next/og";
import { AppSymbol } from "@/lib/appIcon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS rundet die Ecken selbst ab
export default function Icon() {
  return new ImageResponse(<AppSymbol groesse={180} />, size);
}
