import { ogImage, ogSize } from "@/lib/og";
import { getArticles } from "@/server/content";
export const alt = "Article by Swapnil Shiwalay";
export const size = ogSize;
export const contentType = "image/png";
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, a = (await getArticles()).find((x) => x.slug === slug);
  return ogImage(a?.title ?? "Insights for business owners", a?.category_name ?? "Insights");
}
