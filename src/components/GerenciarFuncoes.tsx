// "Gerenciar funções" (027): as funções do ministério (criar, renomear, desativar) dentro da própria Equipe, recolhidas por padrão.
import { Icone } from "@/components/base/Icone";
import { EditorFuncoes } from "@/components/EditorFuncoes";
import type { FuncaoMinisterio } from "@/lib/escalas/consultas";

export function GerenciarFuncoes({ ministerioId, funcoes }: { ministerioId: string; funcoes: FuncaoMinisterio[] }) {
  return (
    <details className="group rounded-cartao border border-borda bg-superficie px-4 pb-4">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 font-titulo text-lg font-extrabold text-tinta [&::-webkit-details-marker]:hidden">
        <Icone nome="seta" tamanho={20} className="transition-transform group-open:rotate-90" />
        <span>Gerenciar funções ({funcoes.filter((f) => f.ativa).length})</span>
      </summary>
      <EditorFuncoes ministerioId={ministerioId} funcoes={funcoes} />
    </details>
  );
}
