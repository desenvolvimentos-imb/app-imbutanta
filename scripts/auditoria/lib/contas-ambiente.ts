// Contas de teste dos ambientes ONLINE para medir as telas logadas (feature 009, relatório 9.6).
// Só lógica pura: abrir o navegador e entrar fica no `medir-telas.ts`.
//
// As credenciais vêm do AMBIENTE do terminal de quem roda o script, nunca de arquivo, de argumento ou do Git
// (o repositório é público), e nunca são impressas: as mensagens de erro citam o NOME das variáveis, não o valor.
// Conta real de membro é proibida na medição (relatório, seção 2.2): só contas criadas para isso no ambiente.
import type { Ator } from "./telas";

export type Conta = { email: string; senha: string };
export type ContasDoAmbiente = Partial<Record<Exclude<Ator, "visitante">, Conta>>;
type Ambiente = Record<string, string | undefined>;

const SUFIXO: Record<Exclude<Ator, "visitante">, string> = { membro: "MEMBRO", lider: "LIDER", admin: "ADMIN" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Nomes das variáveis de uma conta, para a mensagem de ajuda e para os testes. */
export const variaveisDaConta = (ator: Exclude<Ator, "visitante">): [email: string, senha: string] => [
  `AUDITORIA_${SUFIXO[ator]}_EMAIL`,
  `AUDITORIA_${SUFIXO[ator]}_SENHA`,
];

export class ErroContasDoAmbiente extends Error {}

/** As contas dos atores pedidos (o visitante não tem conta). Falha listando TODAS as variáveis que faltam, sem mostrar valores. */
export function contasDoAmbiente(atores: readonly Ator[], ambiente: Ambiente): ContasDoAmbiente {
  const contas: ContasDoAmbiente = {};
  const faltando: string[] = [];
  for (const ator of new Set(atores)) {
    if (ator === "visitante") continue;
    const [nomeEmail, nomeSenha] = variaveisDaConta(ator);
    const email = ambiente[nomeEmail]?.trim();
    const senha = ambiente[nomeSenha];
    if (!email) faltando.push(nomeEmail);
    if (!senha) faltando.push(nomeSenha);
    if (email && senha) contas[ator] = { email, senha };
  }
  if (faltando.length > 0) {
    throw new ErroContasDoAmbiente(
      `Faltam variáveis de ambiente com as contas de teste: ${faltando.join(", ")}. ` +
        "Defina-as no terminal (a senha com `read -s`, para não ficar no histórico) e rode de novo.",
    );
  }
  return contas;
}

/**
 * As rotas do `TELAS` usam o ministério Louvor do seed local. Online o ministério é outro: troca o identificador
 * pelo de `AUDITORIA_MINISTERIO` (precisa ser um UUID, que vira parte do caminho). Rota sem o do seed passa igual.
 */
export function rotaNoAmbiente(rota: string, ministerioDoSeed: string, ambiente: Ambiente): string {
  if (!rota.includes(ministerioDoSeed)) return rota;
  const ministerio = ambiente.AUDITORIA_MINISTERIO?.trim();
  if (!ministerio) {
    throw new ErroContasDoAmbiente("Falta a variável AUDITORIA_MINISTERIO (o identificador do ministério que a conta de líder lidera, no ambiente medido).");
  }
  if (!UUID.test(ministerio)) throw new ErroContasDoAmbiente("AUDITORIA_MINISTERIO precisa ser um UUID (o identificador que aparece na URL do ministério).");
  return rota.replace(ministerioDoSeed, ministerio);
}
