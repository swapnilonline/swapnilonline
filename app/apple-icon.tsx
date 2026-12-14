import { ImageResponse } from "next/og";
import { LOGO_COLOURS, LOGO_DOT, LOGO_RING, MARK_BOX } from "@/lib/logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff" }}><svg viewBox={MARK_BOX} width={132} height={132}><path d={LOGO_RING} fill={LOGO_COLOURS.ring} fillRule="evenodd" /><path d={LOGO_DOT} fill={LOGO_COLOURS.dot} /></svg></div>, size);
}
