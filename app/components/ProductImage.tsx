"use client";

import { useState } from "react";
import NextImage from "next/image";
import { CldImage } from "next-cloudinary";
import {
  IMAGE_PLACEHOLDER,
  IMAGE_SLOTS,
  getImageDeliverySrc,
  type ImageSlot,
} from "@/app/lib/image";

interface ProductImageProps {
  src?: string | null;
  publicId?: string | null;
  alt: string;
  slot?: ImageSlot;
  className?: string;
  fill?: boolean;
  priority?: boolean;
  eager?: boolean;
}

export default function ProductImage({
  src,
  publicId,
  alt,
  slot = "productCard",
  className = "",
  fill: fillOverride,
  priority = false,
  eager = false,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const slotConfig = IMAGE_SLOTS[slot] ?? IMAGE_SLOTS.productCard;
  const useFill = fillOverride ?? slotConfig.fill;
  const delivery = failed
    ? { kind: "local" as const, src: IMAGE_PLACEHOLDER }
    : getImageDeliverySrc(src, publicId);
  const isPlaceholder =
    delivery.kind === "local" && delivery.src === IMAGE_PLACEHOLDER;

  const loading = eager ? "eager" : "lazy";
  const sizes = slotConfig.sizes;
  const crop = slotConfig.crop;
  const width = slotConfig.width ?? 128;
  const height = slotConfig.height ?? 128;
  const objectFit = crop === "limit" ? "contain" : "cover";

  const handleError = () => {
    if (isPlaceholder) return;
    setFailed(true);
  };

  if (delivery.kind === "blob") {
    return (
      <img
        alt={alt}
        className={className}
        height={useFill ? undefined : height}
        loading={priority || eager ? "eager" : "lazy"}
        src={delivery.src}
        width={useFill ? undefined : width}
        style={
          useFill
            ? { width: "100%", height: "100%", objectFit }
            : undefined
        }
        onError={handleError}
      />
    );
  }

  if (delivery.kind === "cloudinary") {
    return (
      <CldImage
        alt={alt}
        className={className}
        crop={crop}
        format="auto"
        gravity="auto"
        quality="auto"
        sizes={sizes}
        src={delivery.publicId}
        onError={handleError}
        {...(useFill
          ? {
              fill: true,
              ...(slotConfig.aspectRatio
                ? { aspectRatio: slotConfig.aspectRatio }
                : {}),
            }
          : { width, height })}
        {...(priority ? { priority: true } : { loading })}
      />
    );
  }

  return (
    <NextImage
      alt={alt}
      className={className}
      sizes={sizes}
      src={delivery.src}
      unoptimized={delivery.src.endsWith(".svg")}
      onError={handleError}
      {...(useFill ? { fill: true } : { width, height })}
      {...(priority ? { priority: true } : { loading })}
    />
  );
}
