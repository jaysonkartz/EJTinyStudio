export const IMAGE_PLACEHOLDER = "/product-placeholder.svg";

export type ImageSlot =
  | "productCard"
  | "productCardThumb"
  | "cartThumb"
  | "galleryHero"
  | "galleryThumb"
  | "adminCard"
  | "editorCover"
  | "editorThumb"
  | "variantThumb"
  | "avatar";

export type ImageCrop = "fill" | "limit";

export type ImageSlotConfig = {
  fill: boolean;
  sizes: string;
  crop: ImageCrop;
  width?: number;
  height?: number;
  aspectRatio?: `${number}:${number}`;
};

export const IMAGE_SLOTS: Record<ImageSlot, ImageSlotConfig> = {
  productCard: {
    fill: true,
    sizes:
      "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw",
    crop: "fill",
    aspectRatio: "1:1",
  },
  productCardThumb: {
    fill: true,
    sizes: "64px",
    crop: "fill",
    aspectRatio: "1:1",
  },
  cartThumb: {
    fill: false,
    width: 128,
    height: 128,
    sizes: "(max-width: 640px) 128px, 96px",
    crop: "fill",
  },
  galleryHero: {
    fill: true,
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 600px",
    crop: "fill",
  },
  galleryThumb: {
    fill: false,
    width: 56,
    height: 56,
    sizes: "56px",
    crop: "fill",
  },
  adminCard: {
    fill: true,
    sizes: "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw",
    crop: "fill",
  },
  editorCover: {
    fill: true,
    sizes: "(max-width: 896px) 100vw, 896px",
    crop: "limit",
  },
  editorThumb: {
    fill: true,
    sizes: "(max-width: 640px) 30vw, 160px",
    crop: "fill",
  },
  variantThumb: {
    fill: false,
    width: 64,
    height: 64,
    sizes: "64px",
    crop: "fill",
  },
  avatar: {
    fill: false,
    width: 32,
    height: 32,
    sizes: "32px",
    crop: "fill",
  },
};

export type ImageDeliverySrc =
  | { kind: "cloudinary"; publicId: string }
  | { kind: "local"; src: string }
  | { kind: "blob"; src: string };

function trimValue(value?: string | null) {
  return String(value || "").trim();
}

function isTransformationSegment(segment: string) {
  return (
    segment.includes(",") ||
    /^(c|w|h|f|q|g|ar|dpr|e|x|y|z|a|b|l|o|r|t|fl|so|du|ac|eo)_/i.test(segment)
  );
}

export function extractCloudinaryPublicId(
  url?: string | null
): string | null {
  const trimmed = trimValue(url);
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (!parsed.hostname.endsWith("cloudinary.com")) return null;

    const match = parsed.pathname.match(/\/(?:image|video|raw)\/upload\/(.+)$/);
    if (!match?.[1]) return null;

    const segments = match[1].split("/").filter(Boolean);
    let index = 0;

    while (index < segments.length) {
      const segment = decodeURIComponent(segments[index] || "");
      if (/^v\d+$/.test(segment)) {
        index += 1;
        break;
      }
      if (isTransformationSegment(segment)) {
        index += 1;
        continue;
      }
      break;
    }

    const publicIdWithExt = segments
      .slice(index)
      .map((segment) => decodeURIComponent(segment))
      .join("/");

    if (!publicIdWithExt) return null;

    return publicIdWithExt.replace(/\.[^./]+$/, "");
  } catch {
    return null;
  }
}

function deliveryFromValue(value: string): ImageDeliverySrc {
  if (value.startsWith("blob:")) {
    return { kind: "blob", src: value };
  }

  if (value.startsWith("http://") || value.startsWith("https://")) {
    const publicId = extractCloudinaryPublicId(value);
    if (publicId) return { kind: "cloudinary", publicId };
    return { kind: "local", src: value };
  }

  if (value.startsWith("/")) {
    return { kind: "local", src: value };
  }

  return { kind: "cloudinary", publicId: value };
}

export function getImageDeliverySrc(
  src?: string | null,
  publicId?: string | null
): ImageDeliverySrc {
  const trimmedSrc = trimValue(src);
  if (trimmedSrc) return deliveryFromValue(trimmedSrc);

  const trimmedPublicId = trimValue(publicId);
  if (trimmedPublicId) return deliveryFromValue(trimmedPublicId);

  return { kind: "local", src: IMAGE_PLACEHOLDER };
}
