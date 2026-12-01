import { isReviewMode, type BodyRegion } from "../../lib/catalog-api";
import { useTermDetail } from "../../lib/use-term-detail";
import AtlasSourceEvidence from "./AtlasSourceEvidence";

export default function AtlasCatalogInspection({
  region,
  termSlug = null,
}: Readonly<{ region: BodyRegion; termSlug?: string | null }>) {
  const { detail } = useTermDetail(termSlug);
  const published = detail?.term.slug === termSlug &&
    detail.term.publication_status === "published" ? detail : null;
  const term = published?.term;
  const fichaHref = "/tecnica?slug=" + encodeURIComponent(termSlug ?? region.slug);

  return (
    <>
      <strong>{region.name_pt}</strong>
      {term && (
        <>
          <span>{term.romanization}</span>
          {term.hangul && <span lang="ko">{term.hangul}</span>}
          {term.pronunciation_pt && <span>Pronúncia: {term.pronunciation_pt}</span>}
          {term.definition_pt && <small>{term.definition_pt.slice(0, 160)}</small>}
        </>
      )}
      {(!isReviewMode || term) && <a className="inline-link" href={fichaHref}>Abrir ficha técnica →</a>}
      <AtlasSourceEvidence kind="technical" sources={published?.sources} />
    </>
  );
}
