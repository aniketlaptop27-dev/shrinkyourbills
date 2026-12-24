import { ogSize, renderHomeImage } from "@/lib/og";

export const alt = "ShrinkYourBills: find out what your LLM bill should be";
export const size = ogSize;
export const contentType = "image/png";

/** Preview card for the homepage on LinkedIn, X and WhatsApp (report pages have their own). */
export default function Image() {
  return renderHomeImage();
}
