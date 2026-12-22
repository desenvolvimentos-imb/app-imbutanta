"use server";
// Organizar o culto (031). Quem pode é decidido pelas funções do banco; aqui só o formato e a tradução dos erros.
import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { validarId } from "@/lib/escalas/validacao";
import { MAX_OBSERVACOES_CULTO } from "@/lib/cultos/tipos";

export async function salvarObservacoes(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const culto = validarId(formData.get("culto"));
  const texto = String(formData.get("observacoes") ?? "").replace(/\r\n/g, "\n").trim();
  const valores = { observacoes: texto };
  if (!culto.ok) return { erro: "Culto não encontrado.", valores };
  if (texto.length > MAX_OBSERVACOES_CULTO) return { erro: `As observações podem ter no máximo ${MAX_OBSERVACOES_CULTO} caracteres.`, valores };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_observacoes_culto", { p_ocorrencia: culto.valor, p_texto: texto });
  if (error) return { erro: traduzirErro(error), valores };
  revalidatePath(`/cultos/${culto.valor}`);
  return { info: "Observações salvas.", valores };
}

export async function marcarEquipe(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const culto = validarId(formData.get("culto"));
  const ministerio = validarId(formData.get("ministerio"));
  if (!culto.ok || !ministerio.ok) return { erro: "Culto não encontrado." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("marcar_equipe_no_culto", {
    p_ocorrencia: culto.valor, p_ministerio: ministerio.valor, p_serve: formData.get("serve") === "1",
  });
  revalidatePath(`/cultos/${culto.valor}`);
  revalidatePath("/cultos");
  return error ? { erro: traduzirErro(error) } : {};
}

export async function configurarCultos(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const equipes = formData.getAll("equipe").map((v) => validarId(v));
  const bruto = String(formData.get("responsavel") ?? "");
  const responsavel = bruto ? validarId(bruto) : null;
  if (equipes.some((e) => !e.ok) || (responsavel && !responsavel.ok)) return { erro: "Ministério não encontrado." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("configurar_culto", {
    p_equipes: equipes.flatMap((e) => (e.ok ? [e.valor] : [])),
    p_responsavel: responsavel?.ok ? responsavel.valor : null,
  });
  if (error) return { erro: traduzirErro(error) };
  revalidatePath("/cultos", "layout");
  return { info: "Configuração salva." };
}
