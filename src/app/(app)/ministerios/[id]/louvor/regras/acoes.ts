"use server";
// Ações das regras editáveis do Louvor (006). A regra de verdade está nas funções SQL (só o gestor,
// ministério ativo e com regras, edição única, revisão por regra); o CONTEÚDO das regras é validado
// aqui, pelo catálogo (`tipos-regra.ts`), e nunca se confia no que veio do formulário: tudo é relido do
// banco e revalidado a cada ação.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import {
  contextoDeValidacao, criarEdicaoNoBanco, descartarEdicaoNoBanco, lerConjuntoRegras, salvarRegraNoBanco,
} from "@/lib/louvor/dados";
import { prepararSalvamento } from "@/lib/louvor/edicao-regra";
import type { EstadoRegra } from "@/lib/louvor/estado";
import { validarId } from "@/lib/louvor/validacao";
import type { ClassificacaoRegra } from "@/lib/louvor/tipos";

const base = (ministerioId: string) => `/ministerios/${ministerioId}/louvor/regras`;
const texto = (formData: FormData, campo: string) => String(formData.get(campo) ?? "");

function atualizar(ministerioId: string) {
  revalidatePath(base(ministerioId), "layout");
  revalidatePath(`/ministerios/${ministerioId}/louvor`);
}

/** Cria a versão em edição (cópia da vigente) e volta à tela das regras. */
export async function comecarEdicao(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const { erro } = await criarEdicaoNoBanco(ministerio.valor);
  if (erro) return { erro: traduzirErro(erro) };
  atualizar(ministerio.valor);
  redirect(base(ministerio.valor));
}

/** Descarta a versão em edição; a vigente não muda. */
export async function descartarEdicao(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const { erro } = await descartarEdicaoNoBanco(ministerio.valor);
  if (erro) return { erro: traduzirErro(erro) };
  atualizar(ministerio.valor);
  redirect(base(ministerio.valor));
}

/** Lê o JSON dos parâmetros enviado pelo formulário (só os campos visíveis); o catálogo valida o conteúdo. */
function lerParametros(valor: string): Record<string, unknown> | null {
  try {
    const lido: unknown = JSON.parse(valor);
    return lido && typeof lido === "object" && !Array.isArray(lido) ? (lido as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Salva uma regra da versão em edição. Valida pelo catálogo; ao desativar ou afrouxar uma regra
 * obrigatória, devolve a consequência e só grava quando o líder confirma ("Entendi, alterar").
 */
export async function salvarRegra(_anterior: EstadoRegra, formData: FormData): Promise<EstadoRegra> {
  const ministerio = validarId(formData.get("ministerio"));
  const codigo = texto(formData, "codigo");
  const revisao = Number(texto(formData, "revisao"));
  const classificacao = texto(formData, "classificacao");
  const parametros = lerParametros(texto(formData, "parametros"));
  if (!ministerio.ok || !codigo || !Number.isInteger(revisao) || !parametros
      || (classificacao !== "obrigatoria" && classificacao !== "preferencia")) {
    return { erro: "Não foi possível salvar a regra. Recarregue a página e tente de novo." };
  }

  const [conjunto, contexto] = await Promise.all([lerConjuntoRegras(ministerio.valor), contextoDeValidacao(ministerio.valor)]);
  if (!conjunto || !contexto) return { erro: "Ministério não encontrado." };
  if (!conjunto.edicao) return { erro: traduzirErro({ message: "edicao_inexistente" }) };
  const atual = conjunto.edicao.regras.find((r) => r.codigo === codigo);
  if (!atual) return { erro: traduzirErro({ message: "regra_inexistente" }) };
  // Edição simultânea (RF-016): a tela mostrava outra revisão desta regra.
  if (atual.revisao !== revisao) return { erro: traduzirErro({ message: "regra_alterada" }) };

  const preparo = prepararSalvamento(
    atual,
    {
      classificacao: classificacao as ClassificacaoRegra, parametros,
      ativa: atual.essencial ? true : formData.get("ativa") === "on",
      observacao: texto(formData, "observacao"),
    },
    { ...contexto, conjunto: conjunto.edicao.regras },
    formData.get("confirmou") === "1",
  );
  if (!preparo.ok) return { errosDeRegra: preparo.erros.map((e) => ({ campo: e.campo, mensagem: e.mensagem })) };
  if (preparo.confirmacaoNecessaria) return { confirmacao: preparo.confirmacaoNecessaria, assinatura: texto(formData, "assinatura") };

  const { erro } = await salvarRegraNoBanco(ministerio.valor, preparo.regra, revisao);
  if (erro) return { erro: traduzirErro(erro) };
  atualizar(ministerio.valor);
  redirect(base(ministerio.valor));
}
