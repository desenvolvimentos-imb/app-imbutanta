// Peso dos pacotes de JavaScript do navegador por rota, a partir da análise do Next
// (`next analyze export`, uma linha JSON por registro; feature 009, contrato de medições, item 5).
// Só lógica pura: quem roda o `next analyze` é o `medir-pacotes.ts`.
//
// Os tamanhos são os que o analisador ESTIMA (comprimido), então servem para comparar antes e depois e para
// apontar quem pesa; o que o navegador de fato baixa é o `bytesJs` do `medir-telas.ts`.

export type Registro = {
  type: string;
  route?: string;
  filename?: string;
  source_path?: string;
  size?: number;
  compressed_size?: number;
  kind?: string;
  outputs?: string[];
};

export type PesoDaRota = {
  rota: string;
  /** Pacotes que toda página carrega (o "bootstrap" do Next). */
  compartilhadoGz: number;
  /** Compartilhado mais os pacotes que dependem dos componentes da rota. */
  totalGz: number;
  totalBruto: number;
  arquivos: number;
};

const ehJsDoNavegador = (arquivo: string | undefined): arquivo is string => !!arquivo && arquivo.startsWith("[client-fs]") && arquivo.endsWith(".js");

export function pesoPorRota(registros: readonly Registro[]): PesoDaRota[] {
  const tamanho = new Map<string, { gz: number; bruto: number }>();
  for (const r of registros) {
    if (r.type !== "part" || !ehJsDoNavegador(r.filename)) continue;
    const chave = `${r.route}|${r.filename}`;
    const atual = tamanho.get(chave) ?? { gz: 0, bruto: 0 };
    tamanho.set(chave, { gz: atual.gz + (r.compressed_size ?? 0), bruto: atual.bruto + (r.size ?? 0) });
  }

  const grupos = new Map<string, { boot: Set<string>; dependentes: Set<string> }>();
  for (const r of registros) {
    if (r.type !== "group" || !r.route) continue;
    const g = grupos.get(r.route) ?? { boot: new Set<string>(), dependentes: new Set<string>() };
    for (const arquivo of r.outputs ?? []) if (ehJsDoNavegador(arquivo)) (r.kind === "bootstrap" ? g.boot : g.dependentes).add(arquivo);
    grupos.set(r.route, g);
  }

  const soma = (rota: string, arquivos: Iterable<string>) => {
    let gz = 0;
    let bruto = 0;
    for (const a of arquivos) {
      const t = tamanho.get(`${rota}|${a}`);
      if (t) {
        gz += t.gz;
        bruto += t.bruto;
      }
    }
    return { gz, bruto };
  };

  return [...grupos].map(([rota, g]) => {
    const todos = new Set([...g.boot, ...g.dependentes]);
    const total = soma(rota, todos);
    return { rota, compartilhadoGz: soma(rota, g.boot).gz, totalGz: total.gz, totalBruto: total.bruto, arquivos: todos.size };
  });
}

/** Quanto cada pacote npm (ou pasta do projeto) contribui para o JS do navegador de UMA rota. */
export function pesoPorPacote(registros: readonly Registro[], rota: string): { pacote: string; gz: number; bruto: number }[] {
  const por = new Map<string, { gz: number; bruto: number }>();
  for (const r of registros) {
    if (r.type !== "part" || r.route !== rota || !ehJsDoNavegador(r.filename)) continue;
    const caminho = r.source_path ?? "";
    const npm = /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(caminho);
    const pacote = npm ? npm[1] : caminho.replace("[project]/", "").split("/").slice(0, 2).join("/");
    const atual = por.get(pacote) ?? { gz: 0, bruto: 0 };
    por.set(pacote, { gz: atual.gz + (r.compressed_size ?? 0), bruto: atual.bruto + (r.size ?? 0) });
  }
  return [...por].map(([pacote, t]) => ({ pacote, ...t })).sort((a, b) => b.gz - a.gz);
}
