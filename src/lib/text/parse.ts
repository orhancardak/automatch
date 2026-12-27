/** Rule-based reading of Turkish and English free text. Pure, and the fallback whenever AI is off or fails. */
import { BODY_TYPES, POWERTRAINS } from "../engine/domain";
import type { BodyType, Criterion, ParsedPreferences, ParseResult, Powertrain, Transmission } from "../engine/types";

const TOP = 5;
const TRIPS = { perDay: 300, perWeek: 52, perMonth: 12 } as const;
const MILE_KM = 1.609;
const BUDGET_MIN = 100_000, BUDGET_MAX = 100_000_000;
const KM_MIN = 1_000, KM_MAX = 200_000;

const FOLD: Record<string, string> = { ı: "i", ş: "s", ğ: "g", ü: "u", ö: "o", ç: "c", â: "a", î: "i", û: "u", "’": "'", "‘": "'", "`": "'" };
/** Lower case with Turkish rules, then ASCII letters. Keeps the length, so positions map back to the input. */
export function fold(s: string): string {
  return Array.from({ length: s.length }, (_, i) => { const c = s[i]!.toLocaleLowerCase("tr"); return FOLD[c] ?? (c.length === 1 ? c : s[i]!); }).join("");
}

const WORDS: Record<string, number> = {
  bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90, yuz: 100, bucuk: 0.5,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, hundred: 100,
};
const WORD = `(?:${Object.keys(WORDS).join("|")})`;
const N = `(?:\\d+(?:[.,]\\d+)*(?:\\s+bucuk)?|\\b${WORD}(?:\\s+${WORD})*(?:\\s+and\\s+a\\s+half)?)`;
const MILLION = "(?:milyon|million|mio|mn|m)", THOUSAND = "(?:bin|thousand|k)";
const SUFFIX = "(?:'?(?:luk|lik|lira|un|in|a|e|u|i|ya|ye|dan|den|nun|nin))?";
const CURRENCY = "(?:\\s*(?:tl|try|lira|₺)(?:'?[a-z]{1,4})?(?![a-z]))?";

function toNumber(s: string): number {
  const digits = s.match(/^\d+(?:[.,]\d+)*/)?.[0]?.replace(/^(\d{1,3}(?:[.,]\d{3})+)[.,]\d{1,2}$/, "$1");
  if (digits) {
    const v = /^\d{1,3}(?:[.,]\d{3})+$/.test(digits) ? Number(digits.replace(/[.,]/g, "")) : Number(digits.replace(",", "."));
    return /bucuk/.test(s) ? v + 0.5 : v;
  }
  let v = 0;
  for (const w of s.replace(/\s+and\s+a\s+half/, " bucuk").split(/\s+/)) { const n = WORDS[w] ?? 0; v = n === 100 ? (v || 1) * 100 : v + n; }
  return v;
}

const NEG_AFTER = /^[a-z']*(?:\s+(?:arac|araba|otomobil|model|vites|yakit|car|cars|bir|sey))*,?\s*(?:olmasin|istemiyoru[mz]|istemem|haric|disinda|olmaz|sevmiyorum|onemli degil|onemsiz|umrumda degil|degil|not important|doesn't matter|isn't important)/;
const NEG_BEFORE = /(?:\bno|\bnot|\bnot an?|\bwithout(?: an?)?|\bexcept|\b(?:don't|do not|dont) want(?: an?)?|\banything but(?: an?)?|\bavoid) $/;
const ANY_AFTER = /^[a-z']*(?:\s+(?:vites|yakit|kasa|govde|tipi))*\s*(?:fark ?etmez|farketmez|olabilir de olmayabilir de|doesn't matter|either way|is fine either way)/;

/** Text with a memory of what has been understood. */
class Reader {
  text: string; used: boolean[];
  constructor(readonly input: string) { this.text = fold(input); this.used = new Array<boolean>(input.length).fill(false); }
  /** Finds matches in text that is still free and marks them as understood. Return false from `fn` to leave one alone. */
  eat(re: RegExp, fn: (m: RegExpExecArray, before: string, after: string) => boolean | void): void {
    const g = new RegExp(re.source, "g");
    for (let m = g.exec(this.text); m; m = g.exec(this.text)) {
      if (!m[0]) { g.lastIndex++; continue; }
      const end = m.index + m[0].length;
      if (this.used.slice(m.index, end).some(Boolean)) continue;
      if (fn(m, this.text.slice(0, m.index), this.text.slice(end)) !== false) this.mark(m.index, end);
    }
  }
  mark(from: number, to: number) { this.used.fill(true, from, to); }
  /** Marks a negation or "any" phrase that follows a match. */
  markAfter(from: number, re: RegExp) { const m = this.text.slice(from).match(re); if (m) this.mark(from, from + m[0].length); }
  rest(): string[] {
    const out: string[] = []; let run: string[] = [];
    const flush = () => { if (run.length) out.push(run.join(" ")); run = []; };
    for (const m of this.input.matchAll(/[çcÇC]ok\s+yol(?![\p{L}])|[^\s,;.!?()]+(?:[.,'][^\s,;.!?()]+)*|[,;.!?()]/gu)) {
      const word = m[0], at = m.index;
      if (/^[,;.!?()]$/.test(word) || this.used.slice(at, at + word.length).some(Boolean)) { flush(); continue; }
      if (STOP.has(fold(word))) continue;
      run.push(word);
    }
    flush();
    return out;
  }
}

/** Words that carry no preference. Skipping them keeps the "we did not understand" list honest and short. */
const STOP = new Set(("ve veya ya da ile icin bir bi araba arabasi arabam arac araci araclar otomobil istiyorum istiyoruz isterim lazim ariyorum ariyoruz almak alacagim alacagiz dusunuyorum olsun olan olabilir olur sey bana bize benim bizim ben biz var varim butce butcem butcesi butcemiz param paramiz en fazla cok max maksimum maximum kadar altinda alti ustu civari civarinda yaklasik ortalama tl try lira yil yilda yillik yapiyorum yapiyoruz yaparim yapariz kullaniyorum kullaniyoruz kullanim kullanacagim genelde genellikle cogunlukla cogu daha ama fakat hem de da ki mi biraz iyi guzel su bu o gibi olmali olmasi onemli onceligim oncelik tercih ederim ederiz tercihen vites yakit yakitli model sifir yeni kasa " +
  "i i'm im a an the and or for with want wants need needs looking look am is are my me we our us of to in on at car cars vehicle something please would like budget around about approximately max maximum up under below less than drive driving do year yearly per every mostly usually mainly but also some good nice new that has have which it be should very really important priority prefer one i'd").split(" "));

const FUEL: Record<Powertrain, RegExp> = {
  phev: /\b(?:plug-?\s?in(?:\s+(?:hibrit|hybrid))?|phev|sarj edilebilir hibrit)[a-z]*/,
  bev: /\b(?:elektrikli|elektrik|electric|bev)(?:\s+(?:car|araba|arac))?\b/,
  hybrid: /\b(?:hibrit|hybrid|hibrid)[a-z]*/, diesel: /\b(?:dizel|diesel|mazot)[a-z]*/, lpg: /\b(?:lpg|tuplu|otogaz)[a-z']*/, petrol: /\b(?:benzin|petrol|gasoline)[a-z]*/,
};
const BODY: Record<BodyType, RegExp> = {
  suv: /\b(?:suv|crossover|cip|jip|jeep)(?:'?(?:s|lar|ler))?\b/, sedan: /\b(?:sedan|saloon)[a-z]*/, hatchback: /\b(?:hatchback|hatch|hb)\b/,
  wagon: /\b(?:station(?:\s?wagon)?|steysin|wagon|estate)\b/, mpv: /\b(?:mpv|minivan|people carrier)\b/,
};
const PRIORITY: Record<Criterion, RegExp> = {
  runningCost: /\b(?:az yak[a-z]*|yakit(?:i)? (?:az|tuketimi|masrafi|tasarrufu|ekonomisi)[a-z]*|dusuk (?:yakit|tuketim)[a-z]*|tasarruflu|ekonomik|fuel[- ](?:economy|efficien[a-z]*|costs?|consumption)|low (?:fuel|running|consumption)(?: costs?)?|economical|efficient|good mileage|cheap to run)\b/,
  price: /\b(?:ucuz[a-z]*|uygun fiyat[a-z]*|hesapli|fiyat[ /-]performans|cheap|affordable|low price|value for money)\b/,
  space: /\b(?:genis(?:lik)?|ferah|(?:buyuk |genis )?bagaj[a-z]*|ic hacim|spacious|roomy|(?:big |large )?(?:boot|trunk)|luggage)\b/,
  safety: /\b(?:guven(?:li|lik)[a-z]*|emniyet[a-z]*|safe(?:ty)?|safest)\b/,
  performance: /\b(?:performans[a-z]*|hizli|guclu|seri|sportif|performance|fast|quick|powerful|sporty)\b/,
  emissions: /\b(?:cevreci|cevre dostu|dusuk emisyon|emisyon[a-z]*|eco-?friendly|low emissions?|green)\b/,
};

export function parseText(input: string): ParseResult {
  const r = new Reader(input.normalize("NFC"));
  const p: ParsedPreferences = {};
  const weights: Partial<Record<Criterion, number>> = {};

  // Down payments and instalments are not a budget. They stay in the "not understood" list.
  const notBudget = /(?:pesinat[a-z]*|taksit[a-z]*|aylik|ayda|kredi[a-z]*|down ?payment|instal?ments?|monthly|deposit)(?:\s+(?:olarak|of))?\s*$/;
  const notBudgetAfter = /^\s*(?:(?:dolar[a-z]*|(?:euro|avro|usd|eur|gbp|dollars?|pounds?)(?![a-z]))|[$€£]|(?:tl|lira|₺)?\s*(?:pesinat|taksit|kredi|down ?payment|deposit|a month|per month|monthly))/;

  r.eat(new RegExp(`(${N})\\s*(${THOUSAND})?\\s*(km|kilomet[a-z]*|miles?)\\b(?:\\s+yol\\b)?`), (m, before, after) => {
    const near = `${before.slice(-24)} | ${after.slice(0, 20)}`;
    if (/menzil|range/.test(near)) return false;
    let v = toNumber(m[1]!) * (m[2] ? 1000 : 1) * (m[3]!.startsWith("mil") ? MILE_KM : 1);
    if (/gunde|gunluk|her gun|daily|per day|a day/.test(near)) v *= TRIPS.perDay;
    else if (/haftada|haftalik|weekly|per week|a week/.test(near)) v *= TRIPS.perWeek;
    else if (/ayda|aylik|monthly|per month|a month/.test(near)) v *= TRIPS.perMonth;
    if (v < KM_MIN || v > KM_MAX) return false;
    p.kmPerYear = Math.round(v / 100) * 100;
  });
  if (p.kmPerYear !== undefined) r.eat(/\b(?:gunde|gunluk|her gun|haftada|haftalik|ayda|aylik|daily|day|weekly|week|monthly|month)\b/, () => {});

  const amounts: number[] = [];
  const amount = (v: number, before: string, after: string) => {
    if (v < BUDGET_MIN || v > BUDGET_MAX || /[$€£]\s*$/.test(before) || notBudget.test(before) || notBudgetAfter.test(after)) return false;
    amounts.push(v); return true;
  };
  // "1-1,5 milyon": one unit for both ends, the upper end is the budget
  r.eat(new RegExp(`(${N})\\s*(?:-|–|ile|ila|to)\\s*(${N})\\s*(${MILLION}|${THOUSAND})${SUFFIX}(?![a-z])${CURRENCY}`), (m, before, after) => amount(toNumber(m[2]!) * (/^m/.test(m[3]!) ? 1e6 : 1e3), before, after));
  r.eat(new RegExp(`(${N})\\s*${MILLION}${SUFFIX}(?![a-z])(?:\\s+(?:ve\\s+)?(${N})\\s*${THOUSAND}${SUFFIX}(?![a-z])(?!\\s*(?:km|kilomet)))?${CURRENCY}`), (m, before, after) => amount(Math.round(toNumber(m[1]!) * 1e6 + (m[2] ? toNumber(m[2]) * 1e3 : 0)), before, after));
  r.eat(new RegExp(`(${N})\\s*${THOUSAND}${SUFFIX}(?![a-z])${CURRENCY}`), (m, before, after) => amount(toNumber(m[1]!) * 1e3, before, after));
  r.eat(new RegExp(`₺?\\s*(\\d+(?:[.,]\\d+)*)${CURRENCY}`), (m, before, after) => amount(toNumber(m[1]!), before, after));
  if (amounts.length) p.budgetTry = Math.max(...amounts);

  /** Collects wanted and refused options. Returns null when the subject was not mentioned. */
  const choose = <T extends string>(all: readonly T[], dict: Record<T, RegExp>): T[] | null => {
    const yes = new Set<T>(), no = new Set<T>(); let any = false;
    for (const k of Object.keys(dict) as T[]) r.eat(dict[k], (m, before, after) => {
      const end = m.index + m[0].length;
      if (ANY_AFTER.test(after)) { any = true; r.markAfter(end, ANY_AFTER); return; }
      const after_ = NEG_AFTER.test(after), before_ = before.match(NEG_BEFORE);
      if (after_) r.markAfter(end, NEG_AFTER);
      if (before_) r.mark(m.index - before_[0].length, m.index);
      (after_ || before_ ? no : yes).add(k);
    });
    if (yes.size) return all.filter((k) => yes.has(k));
    if (no.size) return all.filter((k) => !no.has(k));
    return any ? [] : null;
  };
  const powertrains = choose(POWERTRAINS, FUEL);
  if (powertrains) p.powertrains = powertrains;
  const transmissions = choose<Transmission>(["automatic", "manual"], { automatic: /\b(?:otomatik|automatic|auto|dsg|cvt)(?:\s+(?:vites[a-z]*|transmission|gearbox))?\b/, manual: /\b(?:manuel|manual|duz vites)(?:\s+(?:vites[a-z]*|transmission|gearbox))?\b/ });
  // Asking for both is the same as having no preference.
  if (transmissions) p.transmissions = transmissions.length === 2 ? [] : transmissions;
  const bodyTypes = choose(BODY_TYPES, BODY);
  if (bodyTypes) p.bodyTypes = bodyTypes;

  r.eat(new RegExp(`(${N})\\s*(?:-\\s*)?(?:kisilik|kisiyiz|kisi|koltuk[a-z]*|seats?|seater|people)\\b`), (m) => { const n = toNumber(m[1]!); if (n < 1 || n > 9) return false; p.people = n; });
  r.eat(new RegExp(`\\bfamily of (${N})(?![\\w.,]*\\d)`), (m) => { const n = toNumber(m[1]!); if (n < 1 || n > 9) return false; p.people = n; weights.space = TOP; weights.safety = TOP; });
  r.eat(new RegExp(`(${N})\\s*(?:tane\\s+)?(?:cocu[a-z]*|kids?|children|child)\\b`), (m) => { const n = toNumber(m[1]!); if (n < 1 || n > 7) return false; p.people ??= n + 2; });

  let city = false, highway = false;
  r.eat(/\b(?:sehirler ?arasi|sehir ?disi|uzun yol[a-z]*|otoyol[a-z]*|otoban[a-z]*|highway|motorway|long (?:trips?|distance|drives?))\b/, () => { highway = true; });
  r.eat(/\b(?:sehir ?ici[a-z]*|sehirde|sehir (?=arabasi|araci)|trafik[a-z]*|city|in town|urban|commut[a-z]*)\b/, () => { city = true; });
  if (city || highway) p.cityShare = city && highway ? 0.5 : city ? 0.8 : 0.2;

  const noCharger = /yok|yapam|edem|takam|olmaz|olmuyor|can't|cannot|^no |haven't|don't have/;
  r.eat(/\b(?:(?:(?:ev(?:de|imde|im)?|is(?:te|yerinde|yerimde)?)(?:\s+(?:ya da|veya|ve)\s+(?:ev|is)(?:de|te|imde|yerinde)?)?\s+)?sarj(?:im|imiz)?(?:\s+(?:imkan[a-z]*|istasyon[a-z]*|yeri[a-z]*|cihaz[a-z]*|unitesi|aleti))?\s+(?:var|yok|yapam[a-z]*|yapabil[a-z]*|edem[a-z]*|edebil[a-z]*|olmaz|olmuyor|takam[a-z]*)|(?:ev(?:de|imde|im)|is(?:te|yerinde|yerimde))\s+sarj[a-z]*(?:\s+(?:imkan[a-z]*|istasyon[a-z]*))?|(?:can't |cannot |can |no )?(?:home charg[a-z]*|charg(?:e|er|ing) at (?:home|work)))\b/, (m) => { p.canCharge = !noCharger.test(m[0]); });

  r.eat(/\baile[a-z]*|\bfamily\b/, () => { weights.space = TOP; weights.safety = TOP; });
  for (const k of Object.keys(PRIORITY) as Criterion[]) r.eat(PRIORITY[k], (m, before, after) => {
    const end = m.index + m[0].length, b = before.match(NEG_BEFORE);
    const no = NEG_AFTER.test(after) || !!b;
    if (NEG_AFTER.test(after)) r.markAfter(end, NEG_AFTER);
    if (b) r.mark(m.index - b[0].length, m.index);
    weights[k] = no ? 0 : TOP;
  });
  if (Object.keys(weights).length) p.weights = weights;

  let wantsReliability = false;
  r.eat(/\b(?:sorunsuz|dayanikli[a-z]*|saglam|ariza yapma[a-z]*|kronik sorun[a-z]*|reliab[a-z]*|trouble-?free|durable)\b/, () => { wantsReliability = true; });

  return { preferences: p, unknown: r.rest(), wantsReliability, budgetMissing: p.budgetTry === undefined };
}
