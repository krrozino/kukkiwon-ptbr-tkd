import { useEffect, useState } from "react";
import {
  formatRequirementSequence,
  safeMediaUrl,
  requirementKindLabels,
  type Curriculum,
} from "../lib/curriculum";
import TermContext from "./TermContext";
import MediaPlayer, { type SchoolMedia } from "./MediaPlayer";
import type { SchoolTerm } from "../lib/school-api";
import { getLibraryItem, libraryItemHref } from '../lib/library';
import { matchuoEntries } from '../data/matchuo-kyorugi-guide';
function schoolSteps(outline = "") {
  const occurrences = new Map<string, number>();
  return outline.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(text => {
    const occurrence = (occurrences.get(text) ?? 0) + 1;
    occurrences.set(text, occurrence);
    return { text, id: JSON.stringify([text, occurrence]) };
  });
}

export default function CurriculumView({
  value,
  school = "Currículo pessoal",
  identity = "local",
  media = [],
  schoolTerms = [],
  ownerAccess = false,
}: {
  value: Curriculum;
  school?: string;
  identity?: string;
  media?: SchoolMedia[];
  schoolTerms?: SchoolTerm[];
  ownerAccess?: boolean;
}) {
  const [preview, setPreview] = useState<string | null>(null),
    [checked, setChecked] = useState<string[]>([]),
    [loadedKey, setLoadedKey] = useState<string|null>(null),
    [error, setError] = useState("");
  const key = "tkd:checklist:" + identity;
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      if (!Array.isArray(data) || !data.every((x) => typeof x === "string"))
        throw new Error();
      setChecked(data);
    } catch {
      setChecked([]);
      setError("Não foi possível ler o checklist deste navegador.");
    }
    setLoadedKey(key);
  }, [key]);
  const toggle = (id: string) => {
    const next = checked.includes(id)
      ? checked.filter((x) => x !== id)
      : [...checked, id];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setChecked(next);
      setError("");
    } catch {
      setError("Não foi possível salvar o checklist neste navegador.");
    }
  };
  return (
    <div className="curriculum-view" aria-busy={loadedKey!==key}>
      <p className="tag">{school}</p>
      <h2>{value.title}</h2>
      <p>{value.description}</p>
      <p className="fine-print">Requisitos da escola · conteúdo e avaliação definidos pelo professor, sem equivalência com exigências oficiais da Kukkiwon.</p>
      <p className="fine-print">
        O checklist registra seu estudo neste navegador; a graduação é avaliada
        pelo professor.
      </p>
      {error && <p role="alert">{error}</p>}
      {value.grades.map((g) => (
        <section className="grade-view" key={g.id}>
          <h3>
            <span className="belt-mark" />
            {g.name}
          </h3>
          <p className="fine-print">
            {
              g.requirements.filter((r) => checked.includes(g.id + ":" + r.id))
                .length
            }{" "}
            de {g.requirements.length} conteúdos estudados
          </p>
          {g.requirements.length === 0 && <p className="fine-print">Esta graduação ainda não possui conteúdos definidos pelo professor.</p>}
          <ul className="requirements">
            {g.requirements.map((r) => {
              const steps = schoolSteps(r.sequenceOutline);
              const reference = r.referenceUrl && safeMediaUrl(r.referenceUrl);
              const sequenceLabel = formatRequirementSequence(r);
              const modality = r.kind === "matchuo-kyorugi" && r.sequenceType && !r.termSlug && !r.schoolTermId
                ? matchuoEntries.find((entry) => entry.modalityKey === r.sequenceType)
                : undefined;
              const slug = r.termSlug || modality?.slug || "";
              const libraryItem = getLibraryItem(slug);
              const libraryHref = libraryItemHref(slug);
              return (
                <li key={r.id}>
                  <label>
                    <input
                      type="checkbox"
                      disabled={loadedKey!==key}
                      checked={checked.includes(g.id + ":" + r.id)}
                      onChange={() => toggle(g.id + ":" + r.id)}
                    />
                    <strong>{r.title}</strong>
                  </label>
                  <span className="pill">{requirementKindLabels[r.kind] || r.kind}</span>
                  {sequenceLabel && <span className="pill">{sequenceLabel}</span>}
                  {r.schoolTermId &&
                    (schoolTerms.find((t) => t.id === r.schoolTermId) ? (
                      <div className="school-technique">
                        <strong>
                          {
                            schoolTerms.find((t) => t.id === r.schoolTermId)!
                              .title
                          }
                        </strong>
                        <p>
                          {
                            schoolTerms.find((t) => t.id === r.schoolTermId)!
                              .description
                          }
                        </p>
                        <small>
                          Técnica própria da escola · sem homologação editorial
                        </small>
                      </div>
                    ) : (
                      <p className="fine-print">
                        Técnica própria privada ou indisponível neste acesso.
                      </p>
                    ))}
                  {steps.length > 0 && <div>
                    <strong>Etapas da escola · {steps.length}</strong>
                    <ol>{steps.map(step => <li key={step.id}>{step.text}</li>)}</ol>
                  </div>}
                  <p>{r.notes}</p>
                  {reference && <a className="inline-link" href={reference} target="_blank" rel="noopener noreferrer">
                    Referência da escola para {r.title}
                  </a>}
                  {libraryItem && libraryHref ? (
                    <a className="inline-link curriculum-library-link" href={libraryHref}>
                      Consultar {libraryItem.term.romanization || libraryItem.term.name} na biblioteca
                    </a>
                  ) : r.termSlug && (
                    <button
                      className="text-button"
                      disabled={loadedKey!==key}
                      onClick={() => setPreview(r.termSlug)}
                    >
                      Consultar {r.termSlug} aqui ↗
                    </button>
                  )}
                  {r.mediaId &&
                    (media.find((m) => m.id === r.mediaId) ? (
                      <MediaPlayer
                        media={media.find((m) => m.id === r.mediaId)!}
                        ownerAccess={ownerAccess}
                      />
                    ) : (
                      <p className="fine-print">
                        Demonstração privada ou indisponível neste acesso.
                      </p>
                    ))}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {preview && (
        <TermContext slug={preview} compact onClose={() => setPreview(null)} />
      )}
    </div>
  );
}
