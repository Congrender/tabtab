/** Manual images live in /public/images/manual. Lessons reference them as "images/<file>". */
export const manualImg = (src: string) => (/^(https?:)?\//.test(src) ? src : `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/manual/${src.replace(/^\.?\/?images\//, "")}`);

export default function Figure({ src, caption, alt }: { src: string; caption?: string; alt?: string }) {
  return (
    <figure className="my-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={manualImg(src)} alt={alt ?? caption ?? ""} loading="lazy" className="max-w-full rounded-md border border-line bg-sunken" />
      {caption && <figcaption className="mt-2 text-sm leading-[22px] text-muted">{caption}</figcaption>}
    </figure>
  );
}
