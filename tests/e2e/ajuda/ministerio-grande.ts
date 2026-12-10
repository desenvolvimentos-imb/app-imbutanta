// Ajuda para testes (022): um ministério com MUITAS pessoas (dados fictícios), para provar que as listas continuam compactas.
import { clienteAdmin } from "./admin";
import { emailNovo, SENHA } from "./email";
import { DADOS_META } from "./dados-pessoais";

export const ID_LUCAS = "11111111-1111-1111-1111-111111111102"; // lider@teste.local (seed)

export type MinisterioGrande = { id: string; nome: string; pessoas: { id: string; nome: string }[] };

/** Ministério novo liderado por Lucas, com `quantidade` participantes aprovados chamados "Pessoa Lista 001"… (3 deles líderes). */
export async function criarMinisterioGrande(quantidade = 60): Promise<MinisterioGrande> {
  const admin = clienteAdmin();
  const marca = `${Date.now()}`.slice(-6);
  const nome = `Grande ${marca}`;
  const { data: min, error } = await admin.from("ministerios").insert({ nome, descricao: "Ministério de teste com muita gente" }).select("id").single();
  if (error) throw error;
  const pessoas: { id: string; nome: string }[] = [];
  for (let lote = 0; lote < quantidade; lote += 10) {
    const criadas = await Promise.all(
      Array.from({ length: Math.min(10, quantidade - lote) }, async (_, k) => {
        const n = lote + k + 1;
        const nomePessoa = `Pessoa Lista ${String(n).padStart(3, "0")} ${marca}`;
        const { data, error: e } = await admin.auth.admin.createUser({
          email: emailNovo(`lista${n}`),
          password: SENHA,
          email_confirm: true,
          user_metadata: { ...DADOS_META, nome: nomePessoa },
        });
        if (e) throw e;
        await admin.from("perfis").update({ situacao: "aprovado" }).eq("id", data.user.id);
        return { id: data.user.id, nome: nomePessoa };
      }),
    );
    pessoas.push(...criadas);
  }
  await admin.from("participacoes_ministerio").insert([
    { ministerio_id: min.id, perfil_id: ID_LUCAS, papel: "lider" },
    ...pessoas.map((p, i) => ({ ministerio_id: min.id, perfil_id: p.id, papel: i < 2 ? "lider" : "participante" })),
  ]);
  return { id: min.id as string, nome, pessoas };
}
