import { ImageResponse } from "next/og";
import { AppSymbol } from "@/lib/appIcon";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<AppSymbol groesse={512} rund={112} />, size);
}
