import heroImage from "@/assets/salon-hero.jpg.asset.json";
import cutImage from "@/assets/haircut.jpg.asset.json";
import blowoutImage from "@/assets/blowout.jpg.asset.json";
import colorImage from "@/assets/color.jpg.asset.json";
import studioImage from "@/assets/studio.jpg.asset.json";

export interface SalonAsset {
  url: string;
  alt: string;
  width: number;
  height: number;
}

const DEFAULT_SERVICE_MEDIA: SalonAsset = {
  url: cutImage.url,
  alt: "A carefully crafted sleek bob haircut in natural studio light",
  width: 1472,
  height: 1104,
};

const SERVICE_MEDIA_MAP: Record<string, SalonAsset> = {
  cut: DEFAULT_SERVICE_MEDIA,
  style: {
    url: blowoutImage.url,
    alt: "Glossy golden waves after a professional signature blowout",
    width: 1472,
    height: 1104,
  },
  color: {
    url: colorImage.url,
    alt: "Dimensional brunette color and luminous caramel highlights",
    width: 1472,
    height: 1104,
  },
  beard: {
    url: studioImage.url,
    alt: "Warm salon styling station prepared for tailored grooming",
    width: 1472,
    height: 1104,
  },
  treatment: {
    url: heroImage.url,
    alt: "Healthy, hydrated hair and soothing scalp ritual results",
    width: 1152,
    height: 1440,
  },
};

export function getServiceMedia(imageKey: string): SalonAsset {
  return SERVICE_MEDIA_MAP[imageKey] ?? DEFAULT_SERVICE_MEDIA;
}

export const HERO_MEDIA: SalonAsset = {
  url: heroImage.url,
  alt: "Beautiful brunette waves being styled in a sunlit salon",
  width: 1152,
  height: 1440,
};

export const STUDIO_MEDIA: SalonAsset = {
  url: studioImage.url,
  alt: "A warm, sunlit salon with arched mirrors and leather styling chairs",
  width: 1472,
  height: 1104,
};
