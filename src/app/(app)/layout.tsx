// Área do app: exige conta APROVADA. Quem está pendente, recusado ou sem acesso é levado
// à tela da própria situação (RF-008, RF-024). Permissões por papel ficam em cada página
// (exigirAcesso) e, de verdade, no banco. A estrutura visual (navegação, cabeçalho, abas) é do CascoApp.
import { CascoApp } from "@/components/casco/CascoApp";
import { exigirAcesso } from "@/lib/auth/sessao";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const perfil = await exigirAcesso("/inicio");
  return <CascoApp perfil={perfil}>{children}</CascoApp>;
}
