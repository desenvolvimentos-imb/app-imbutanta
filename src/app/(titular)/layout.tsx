// Telas do TITULAR dos dados (feature 014, "Meus dados"): qualquer pessoa logada, de qualquer situação de conta. Conta aprovada usa o casco do
// app (navegação, cabeçalho); aprovação pendente, recusada ou sem acesso usa um contêiner simples, como as telas de situação. O que a pessoa recebe
// é decidido pelo banco (só devolve os dados de quem chama); aqui só se escolhe a moldura.
import { CascoApp } from "@/components/casco/CascoApp";
import { CascoSimples } from "@/components/casco/CascoSimples";
import { exigirSessao } from "@/lib/auth/sessao";

export default async function LayoutTitular({ children }: { children: React.ReactNode }) {
  const perfil = await exigirSessao();
  if (perfil.situacao === "aprovado") return <CascoApp perfil={perfil}>{children}</CascoApp>;
  return <CascoSimples>{children}</CascoSimples>;
}
