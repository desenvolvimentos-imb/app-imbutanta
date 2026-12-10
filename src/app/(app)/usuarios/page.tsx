import type { Metadata } from "next";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarContatosAprovados } from "@/lib/perfil/consultas";
import { criarClienteServidor } from "@/lib/supabase/server";
import { ListaDeUsuarios, type Usuario } from "./lista";

export const metadata: Metadata = { title: "Usuários" };

export default async function PaginaUsuarios() {
  // Somente administrador. O banco (RLS) também só entrega esta lista a ele.
  await exigirAcesso("/usuarios");

  const supabase = await criarClienteServidor();
  // Sexo e telefone só das pessoas APROVADAS (o banco só devolve ao administrador); as duas consultas andam juntas e uma falha
  // nos contatos não derruba a tela.
  const [{ data }, contatos] = await Promise.all([
    supabase
      .from("perfis")
      .select("id, nome, email, situacao, papel")
      .neq("situacao", "pendente") // pendentes são tratados na tela de aprovação
      .order("nome", { ascending: true }),
    listarContatosAprovados().catch(() => new Map()),
  ]);

  return (
    <>
      <h1 className="text-[28px] leading-tight">Usuários</h1>
      <ListaDeUsuarios usuarios={(data ?? []) as Usuario[]} contatos={Object.fromEntries(contatos)} />
    </>
  );
}
