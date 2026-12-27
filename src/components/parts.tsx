import { partsFor } from "@/lib/engine";
import { PART_KINDS } from "@/lib/engine/domain";
import type { Car, ModelFile } from "@/lib/engine/types";
import { SourceLink } from "./detail";
import { useWords } from "./words";

export function PartPrices({ car, model }: { car: Car; model: ModelFile | undefined }) {
  const { t, f, locale, partPrice } = useWords(), lang = locale === "en" ? "en" : "tr";
  const parts = partsFor(car, model);
  const groups = PART_KINDS.map((kind) => ({ kind, rows: parts.filter((p) => p.kind === kind) })).filter((g) => g.rows.length);
  return (
    <section id="parts" aria-labelledby="parts-t">
      <h2 id="parts-t">{t("part.title")}</h2>
      {!groups.length ? <p className="mt-3">{t("part.none")}</p> : (
        <>
          <p className="mt-1 max-w-[70ch] text-muted">{t("part.note")}</p>
          <dl className="mt-5">
            {groups.map(({ kind, rows }) => (
              <div key={kind} className="grid gap-x-8 gap-y-2 border-t border-line py-4 md:grid-cols-[15rem_minmax(0,1fr)]">
                <dt className="text-lg font-bold leading-snug">{t(`part.kind.${kind}`)}</dt>
                {rows.map((p, i) => {
                  const newest = p.sources.map((s) => s.retrievedAt).sort().at(-1)!;
                  return (
                    <dd key={i} className="md:col-start-2">
                      <div className="grid gap-x-6 sm:grid-cols-[minmax(0,1fr)_auto]">
                        <p>{t(`part.grade.${p.grade}`)}{p.brand && `, ${p.brand}`}</p>
                        <p className="sm:text-right"><span className="text-lg font-bold">{partPrice(p)}</span><span className="text-muted">, {t(`part.per.${p.per}`)}</span></p>
                      </div>
                      {p.note && <p className="text-muted">{p.note[lang]}</p>}
                      <details className="disclosure text-[0.9375rem]">
                        <summary className="!font-normal text-muted">{t("part.source", { date: f.date(newest) })}<span className="sr-only">: {t(`part.kind.${kind}`)}, {t(`part.grade.${p.grade}`)}</span></summary>
                        <ul className="grid gap-2 pb-1">{p.sources.map((s) => <li key={s.url + s.title}><SourceLink source={s} /></li>)}</ul>
                      </details>
                    </dd>
                  );
                })}
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}
