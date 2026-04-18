import Image from "next/image";
import type { ReactNode } from "react";

type SupportPhotoProps = {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  imageClassName?: string;
  overlayClassName?: string;
  priority?: boolean;
  children?: ReactNode;
};

export function SupportPhoto({
  src,
  alt,
  sizes,
  className,
  imageClassName,
  overlayClassName,
  priority = false,
  children,
}: SupportPhotoProps) {
  return (
    <div className={`relative isolate overflow-hidden ${className ?? ""}`}>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        quality={74}
        sizes={sizes}
        className={`object-cover ${imageClassName ?? ""}`}
      />
      <div
        className={`absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(240,248,255,0.12)_40%,rgba(255,255,255,0.56)_100%),radial-gradient(circle_at_top,rgba(255,255,255,0.36),transparent_34%)] ${overlayClassName ?? ""}`}
      />
      {children ? <div className="absolute inset-x-0 bottom-0 z-10 p-5 sm:p-6">{children}</div> : null}
    </div>
  );
}