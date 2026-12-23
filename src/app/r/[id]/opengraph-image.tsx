import { ogSize, renderReportImage } from "@/lib/og";

export const alt = "ShrinkYourBills report: how much this LLM bill could drop";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return renderReportImage(id);
}
