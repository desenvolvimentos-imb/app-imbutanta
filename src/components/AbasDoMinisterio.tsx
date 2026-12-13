// As abas do ministério (027): Escalas, Equipe e Ajustes, no mesmo controle segmentado das áreas. Só mostra as que a pessoa pode
// usar (`abasVisiveis`); quem não participa nem gere não recebe controle nenhum. Esconder não é segurança: o banco decide.
import { Segmentado } from "@/components/base/Segmentado";
import { ABAS_DO_MINISTERIO, enderecoDaAba } from "@/lib/navegacao/definicao";
import { abasVisiveis, type IdDaAba } from "@/lib/ministerios/organizacao";

export function AbasDoMinisterio({ ministerioId, atual, gere, participa }: { ministerioId: string; atual: IdDaAba; gere: boolean; participa: boolean }) {
  const visiveis = abasVisiveis({ gere, participa });
  if (visiveis.length === 0) return null;
  return (
    <Segmentado
      rotuloDoGrupo="Seções do ministério"
      opcoes={ABAS_DO_MINISTERIO.filter((a) => visiveis.includes(a.id)).map((a) => ({
        rotulo: a.rotulo,
        href: enderecoDaAba(ministerioId, a.sufixo),
        atual: a.id === atual,
      }))}
    />
  );
}
