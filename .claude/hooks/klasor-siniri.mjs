// Bir ajanın yalnızca kendi klasörlerinde dosya yazmasını sağlar.
// Kullanım: node klasor-siniri.mjs <frontend|backend|veri>
// Çıkış kodu 2, Claude Code'da işlemi engeller ve nedeni ajana iletir.
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";

const RULES = {
  frontend: {
    allow: ["src/app/", "src/components/", "src/styles/", "messages/", "public/"],
    deny: ["src/app/api/"],
  },
  // Kök ayar dosyaları da backend'e ait olduğu için izin geniş, yasak listesi uzun.
  backend: {
    allow: [""],
    deny: [
      "src/app/[locale]/", "src/components/", "src/styles/", "messages/", "public/",
      "src/lib/", "data/", "scripts/data/", "tests/e2e/", ".claude/", ".git/",
      "claude.md", "docs/spec.md", "docs/kararlar.md", "docs/qa/",
    ],
  },
  veri: { allow: ["data/", "scripts/data/"], deny: [] },
};

function block(message) {
  console.error(message);
  process.exit(2);
}

// Var olan en yakın üst klasörü çözer. Böylece sembolik bağla sınır aşılamaz.
function resolveReal(target) {
  let head = target;
  const tail = [];
  for (;;) {
    try {
      return path.join(realpathSync(head), ...tail);
    } catch {
      const parent = path.dirname(head);
      if (parent === head) return target;
      tail.unshift(path.basename(head));
      head = parent;
    }
  }
}

try {
  const role = process.argv[2];
  const rule = RULES[role];
  if (!rule) block(`Bilinmeyen rol: ${role}`);

  const input = JSON.parse(readFileSync(0, "utf8"));
  const file = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  if (!file) block("Dosya yolu okunamadı, işlem engellendi.");

  const root = resolveReal(path.resolve(process.env.CLAUDE_PROJECT_DIR ?? input.cwd));
  const target = resolveReal(path.resolve(input.cwd ?? root, file));
  // Büyük/küçük harf duyarsız dosya sistemlerinde de aynı sonucu verir.
  const rel = path.relative(root, target).split(path.sep).join("/").toLowerCase();

  const outside = rel === ".." || rel.startsWith("../") || path.isAbsolute(rel);
  const allowed =
    !outside &&
    rule.allow.some((p) => rel.startsWith(p)) &&
    !rule.deny.some((p) => rel.startsWith(p));

  if (!allowed) {
    block(
      `"${role}" ajanı bu dosyaya yazamaz: ${rel}\n` +
        (rule.allow[0] ? `İzinli klasörler: ${rule.allow.join(", ")}\n` : "") +
        (rule.deny.length ? `Yasak yollar: ${rule.deny.join(", ")}\n` : "") +
        "Değişikliği raporunda ilgili ajan için istek olarak yaz.",
    );
  }
} catch (error) {
  block(`Klasör sınırı denetlenemedi: ${error.message}`);
}
