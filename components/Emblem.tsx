import { EMBLEM_PATH, EMBLEM_VIEWBOX } from "@/lib/emblem";

export default function Emblem({ className, title = "Santalum Maison" }: { className?: string; title?: string }) {
  return (
    <svg className={className} viewBox={EMBLEM_VIEWBOX} role="img" aria-label={title}>
      <path d={EMBLEM_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
