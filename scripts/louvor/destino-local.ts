// Travas de segurança dos scripts locais: os dados reais ficam só na máquina de quem os tem. O
// script que carrega dados no banco só aceita o Supabase LOCAL (nunca desenvolvimento online nem
// produção), e os arquivos só são lidos/escritos em lugares conhecidos.
import { realpathSync } from "node:fs";
import path from "node:path";

/** O endereço é o Supabase local (127.0.0.1 ou localhost, exatamente)? */
export function destinoEhLocal(url: string): boolean {
  try {
    const u = new URL(url);
    return (u.protocol === "http:" || u.protocol === "https:") && (u.hostname === "127.0.0.1" || u.hostname === "localhost");
  } catch {
    return false;
  }
}

export class ErroDestino extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroDestino";
  }
}

/** Para a execução antes de qualquer chamada se o destino não for local. */
export function validarDestinoLocal(url: string | undefined): string {
  if (!url || !destinoEhLocal(url)) {
    throw new ErroDestino("Recusado: este script só funciona contra o Supabase LOCAL (127.0.0.1 ou localhost).");
  }
  return url;
}

/** Resolve o caminho real, seguindo links simbólicos quando o arquivo existe. */
function real(caminho: string): string {
  try {
    return realpathSync(caminho);
  } catch {
    return path.resolve(caminho);
  }
}

const dentroDe = (pasta: string, caminho: string) => {
  const relativo = path.relative(pasta, caminho);
  return relativo !== "" && !relativo.startsWith("..") && !path.isAbsolute(relativo);
};

/**
 * Só aceita arquivos de entrada dentro de `dados-locais/` ou o exemplo FICTÍCIO versionado.
 * Impede ler outro lugar (inclusive escapando com `..` ou por link simbólico).
 */
export function validarCaminhoEntrada(caminho: string, raiz: string): string {
  const alvo = real(path.resolve(raiz, caminho));
  const permitidoLocal = dentroDe(real(path.join(raiz, "dados-locais")), alvo);
  const exemplo = real(path.join(raiz, "scripts", "louvor", "exemplo-ficticio.json"));
  if (!permitidoLocal && alvo !== exemplo) {
    throw new ErroDestino("Arquivo recusado: use um arquivo dentro de dados-locais/ ou o exemplo fictício.");
  }
  return alvo;
}

/** Caminho de um arquivo de saída: sempre dentro de `dados-locais/saida/` (nome simples, sem pastas). */
export function caminhoDeSaida(raiz: string, nomeDoArquivo: string): string {
  if (nomeDoArquivo !== path.basename(nomeDoArquivo) || nomeDoArquivo.startsWith(".")) {
    throw new ErroDestino("Nome de arquivo de saída inválido.");
  }
  return path.join(raiz, "dados-locais", "saida", nomeDoArquivo);
}
