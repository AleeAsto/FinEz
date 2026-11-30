"use client";

import Image from "next/image";
import { Package } from "lucide-react";
import { useState } from "react";

export function ProductImage({ url, name }: { url?: string; name: string }) {
  const [failedUrl, setFailedUrl] = useState("");
  const src = url?.trim() ?? "";
  const usable = src.startsWith("https://") && failedUrl !== src;
  return <span className="m-product-image">{usable ? <Image src={src} alt={name} width={64} height={64} unoptimized referrerPolicy="no-referrer" onError={() => setFailedUrl(src)} /> : <span role="img" aria-label={src ? "Imagen no disponible" : "Sin imagen"}><Package size={24} aria-hidden="true" /></span>}</span>;
}
