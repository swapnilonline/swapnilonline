import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const ogSize = { width: 1200, height: 630 };
/** One share-image design. The title is the page's own headline. */
export async function ogImage(title: string, kicker = "Digital Business Strategist & AI Growth Consultant") {
  const [img, bold, body] = await Promise.all([readFile(join(process.cwd(), "public/swapnil-portrait.jpg")), readFile(join(process.cwd(), "assets/fonts/Manrope-700.ttf")), readFile(join(process.cwd(), "assets/fonts/Inter-500.ttf"))]);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#f8f8f5" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 740, padding: "62px 50px 56px 64px" }}>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Inter", fontSize: 23, color: "#344054" }}><span style={{ fontFamily: "Manrope", fontSize: 31, color: "#0b1628" }}>Swapnil Shiwalay</span>{kicker}</div>
        <div style={{ display: "flex", fontFamily: "Manrope", fontSize: title.length > 58 ? 54 : 66, lineHeight: 1.1, letterSpacing: -2, color: "#0b1628" }}>{title}</div>
        <div style={{ display: "flex", fontFamily: "Inter", fontSize: 25, color: "#2457e6" }}>swapnilonline.com</div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`data:image/jpeg;base64,${img.toString("base64")}`} alt="" width={460} height={630} style={{ objectFit: "cover", objectPosition: "center top" }} />
    </div>, { ...ogSize, fonts: [{ name: "Manrope", data: bold, weight: 700 }, { name: "Inter", data: body, weight: 500 }] });
}
