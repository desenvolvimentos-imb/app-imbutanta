"use server";
// Ações das regras do Louvor (037): cada mudança vale ao salvar e vira uma versão nova, com volta pelo histórico. O banco decide quem pode e garante que
// ninguém passa por cima de uma mudança que não viu; o CONTEÚDO é validado aqui, pelo catálogo (`tipos-regra.ts`), sobre o que o banco tem agora.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import { validarConjunto } from "@/lib/louvor/conjunto-regras";
import { aplicarRegraNoBanco, contextoDeValidacao, lerConjuntoRegras, lerVersaoRegras, voltarRegrasNoBanco } from "@/lib/louvor/dados";
import { prepararCriacao, prepararSalvamento } from "@/lib/louvor/edicao-regra";
import type { EstadoRegra } from "@/lib/louvor/estado";
import { descritorOuNulo } from "@/lib/louvor/tipos-regra";
import type { ClassificacaoRegra } from "@/lib/louvor/tipos";
import { validarId } from "@/lib/louvor/validacao";

const texto = (formData: FormData, campo: string) => String(formData.get(campo) ?? "");
const semCodigo = (mensagem: string) => mensagem.replace(/^Regra “[^”]*”: |^Regra nova \([^)]*\): /, "").replace(/^./, (c) => c.toUpperCase());

function atualizar(ministerioId: string) {
  revalidatePath(`/ministerios/${ministerioId}`, "layout");
}

async function lerContexto(ministerioId: string) {
  const [conjunto, contexto] = await Promise.all([lerConjuntoRegras(ministerioId), contextoDeValidacao(ministerioId)]);
  return conjunto && contexto ? { vigente: conjunto.vigente, contexto } : null;
}

/** Muda uma regra: só os campos enviados mudam; o resto fica como está. `ativa=0` tira a regra. */
export async function mudarRegra(_anterior: EstadoRegra, formData: FormData): Promise<EstadoRegra> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const lido = await lerContexto(ministerio.valor);
  if (!lido) return { erro: "Ministério não encontrado." };
  const { vigente, contexto } = lido;
  const numero = Number(texto(formData, "numero"));
  const atual = vigente.regras.find((r) => r.codigo === texto(formData, "codigo"));
  const d = atual && descritorOuNulo(atual);
  if (!atual || !d || numero !== vigente.numero) return { erro: traduzirErro({ message: "versao_editada" }) };

  const parametros = { ...atual.parametros };
  for (const campo of d.campos) {
    const v = texto(formData, campo.nome);
    if (campo.tipo === "inteiro" && /^\d{1,2}$/.test(v)) parametros[campo.nome] = Number(v);
  }
  if (d.chave === "composicao_sexo" && Array.isArray(parametros.vagas)) parametros.masculino = parametros.vagas.length - Number(parametros.feminino);
  const pedida = texto(formData, "classificacao");
  const classificacao: ClassificacaoRegra = pedida === "obrigatoria" || pedida === "preferencia" ? pedida : atual.classificacao;
  // Passou a aceitar gente acima do limite: vale para as mesmas faltas do limite por pessoa.
  if (classificacao === "preferencia" && atual.classificacao === "obrigatoria" && "pode_ultrapassar_para" in parametros) {
    parametros.pode_ultrapassar_para = ["vaga_principal", "audio_minimo"];
  }
  const ativa = formData.has("ativa") ? texto(formData, "ativa") === "1" : true;

  const preparo = prepararSalvamento(atual, { classificacao, parametros, ativa, observacao: atual.observacao }, { ...contexto, conjunto: vigente.regras }, true);
  if (!preparo.ok) return { erro: preparo.erros.map((e) => semCodigo(e.mensagem)).join(" ") };
  const { regra } = preparo;
  const igual = regra.ativa === atual.ativa && regra.classificacao === atual.classificacao
    && Object.entries(regra.parametros).every(([k, v]) => JSON.stringify(v) === JSON.stringify(atual.parametros[k]));
  if (igual) return { info: "Nada mudou." };

  const { erro } = await aplicarRegraNoBanco(ministerio.valor, numero, { ...regra, prefixo: d.prefixoDeCodigo });
  if (erro) return { erro: traduzirErro(erro) };
  atualizar(ministerio.valor);
  return { info: "Salvo." };
}

/** Limite de vezes no mês para quem tem uma função (como o do Vocal 3). */
export async function criarLimite(_anterior: EstadoRegra, formData: FormData): Promise<EstadoRegra> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const lido = await lerContexto(ministerio.valor);
  if (!lido) return { erro: "Ministério não encontrado." };
  const { vigente, contexto } = lido;
  const numero = Number(texto(formData, "numero"));
  if (numero !== vigente.numero) return { erro: traduzirErro({ message: "versao_editada" }) };
  if (!texto(formData, "funcao")) return { erro: "Escolha uma função." };
  const preparo = prepararCriacao({
    chave: "limite_participacoes/funcao", classificacao: "obrigatoria", observacao: null,
    parametros: { funcao: texto(formData, "funcao"), maximo_por_mes: Number(texto(formData, "maximo_por_mes")), nao_ocupa_vagas: [], vaga_opcional: false },
  }, { ...contexto, conjunto: vigente.regras });
  if (!preparo.ok) return { erro: preparo.erros.map((e) => semCodigo(e.mensagem)).join(" ") };
  const { erro } = await aplicarRegraNoBanco(ministerio.valor, numero, { ...preparo.regra, codigo: null, prefixo: preparo.prefixoDeCodigo });
  if (erro) return { erro: traduzirErro(erro) };
  atualizar(ministerio.valor);
  return { info: "Salvo." };
}

/** Volta a valer uma versão anterior, como uma versão nova. */
export async function voltarRegras(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  const numero = Number(texto(formData, "numero"));
  if (!ministerio.ok || !Number.isInteger(numero)) return { erro: "Versão não encontrada." };
  const [versao, contexto] = await Promise.all([lerVersaoRegras(ministerio.valor, numero), contextoDeValidacao(ministerio.valor)]);
  if (!versao || !contexto) return { erro: "Versão não encontrada." };
  // Uma função que saiu do ministério depois daquela versão deixaria a montagem sem funcionar.
  const erros = validarConjunto(versao.versao.regras, contexto);
  if (erros.length > 0) return { erro: `Estas regras não servem mais: ${semCodigo(erros[0].mensagem)}` };
  const { erro } = await voltarRegrasNoBanco(ministerio.valor, numero);
  if (erro) return { erro: traduzirErro(erro) };
  atualizar(ministerio.valor);
  redirect(`/ministerios/${ministerio.valor}/ajustes`);
}
