import type { PackageImage } from "../../types";

interface Props {
  image: PackageImage;
  width: number;
  height: number;
  lazy?: boolean;
  className?: string;
}

/** A cropped view into a photograph. Explicit dimensions prevent layout shift. */
export default function Photo({ image, width, height, lazy = true, className = "" }: Props) {
  return (
    <div className={`photo ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
      <img
        src={image.src}
        alt={image.alt}
        width={width}
        height={height}
        loading={lazy ? "lazy" : "eager"}
        decoding="async"
        style={{
          objectPosition: image.position,
          transformOrigin: image.position,
          transform: image.zoom > 1 ? `scale(${image.zoom})` : undefined,
        }}
      />
    </div>
  );
}
