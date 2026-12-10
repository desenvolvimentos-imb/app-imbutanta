// Refaz os ícones do app instalado e a logo usada no casco a partir da logo da igreja (funcionalidade 021, ADR 0030).
// Roda UMA vez (e de novo só se a logo mudar): `node scripts/identidade/gerar-icones.mjs`. Os PNG gerados são versionados.
//
// Como funciona: a logo verde-azulada (docs/design/logo/logo-verde-azulado.png, que traz uma folga transparente em volta do
// desenho: o script a recorta primeiro) é centralizada num quadrado BRANCO com 20% de
// margem em cada lado. Essa margem é a "zona segura" do ícone `maskable` do Android, que recorta o ícone em círculo ou
// "squircle" conforme o aparelho; sem ela a logo seria cortada. O `apple-touch-icon` não pode ter transparência (o iOS pinta de preto).
//
// Usa o `sharp`, que o Next.js já instala (não está no package.json do projeto de propósito: nenhuma dependência nova).
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

let sharp;
try {
  ({ default: sharp } = await import("sharp"));
} catch {
  console.error("O pacote `sharp` não foi encontrado. Rode `npm ci` (o Next.js o instala) e tente de novo.");
  process.exit(1);
}

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const origem = path.join(raiz, "docs/design/logo/logo-verde-azulado.png");
const MARGEM = 0.2;

/** A logo sem a folga transparente em volta do desenho. */
const recortada = () => sharp(origem).trim({ threshold: 10 });

/** Quadrado branco de `lado` px com a logo no meio, sem transparência. */
async function icone(lado, destino) {
  const miolo = Math.round(lado * (1 - 2 * MARGEM));
  const logo = await recortada().resize(miolo, miolo, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } }).toBuffer();
  await sharp({ create: { width: lado, height: lado, channels: 3, background: "#ffffff" } })
    .composite([{ input: logo, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toFile(destino);
  console.log(`gerado: ${path.relative(raiz, destino)} (${lado}×${lado})`);
}

await mkdir(path.join(raiz, "public/icons"), { recursive: true });
await mkdir(path.join(raiz, "public/logo"), { recursive: true });
await icone(512, path.join(raiz, "public/icons/icon-512.png"));
await icone(192, path.join(raiz, "public/icons/icon-192.png"));
await icone(180, path.join(raiz, "public/icons/apple-touch-icon.png"));

// Logo para o casco e a tela Entrar: recortada, sem margem, fundo transparente (ela vai dentro do quadrado branco do componente LogoIgreja).
const logoCasco = path.join(raiz, "public/logo/logo-verde-azulado.png");
await recortada().resize(256, 256, { fit: "inside" }).png({ compressionLevel: 9 }).toFile(logoCasco);
console.log(`gerado: ${path.relative(raiz, logoCasco)} (256 px)`);
