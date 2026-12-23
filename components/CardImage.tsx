"use client";

import { useState, type ComponentProps } from "react";
import { smallCardUrl } from "@/lib/cardImages";

// A decorative card picture: loads the small version, then the original if that fails.
// `onError` is called only when neither loads.
export default function CardImage({ url, onError, ...props }: { url: string; onError?: () => void } & Omit<ComponentProps<"img">, "src" | "onError" | "ref">) {
  const small = smallCardUrl(url);
  const [failedUrl, setFailedUrl] = useState<string>();
  const src = failedUrl === small ? url : small;

  function handleError() {
    if (src !== url) setFailedUrl(small);
    else onError?.();
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      aria-hidden
      loading="lazy"
      {...props}
      src={src}
      onError={handleError}
      // Prerendered pictures can fail before React attaches onError.
      ref={(img) => { if (img?.complete && img.naturalWidth === 0 && img.currentSrc) handleError(); }}
    />
  );
}
