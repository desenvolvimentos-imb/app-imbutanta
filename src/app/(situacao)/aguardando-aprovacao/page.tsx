import type { Metadata } from "next";
import { Etiqueta, type TomEtiqueta } from "@/components/base/Etiqueta";
import { TelaSituacao } from "@/components/TelaSituacao";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarMeusPedidos, listarMinisteriosAtivos } from "@/lib/ministerios/consultas";
import { FormularioPedirMinisterios } from "./formulario";

export const metadata: Metadata = { title: "Aguardando aprovação" };

const ROTULO_SITUACAO = {
  pendente: "Aguardando o líder",
  aceito: "Aceito",
  recusado: "Recusado",
  cancelado: "Cancelado",
} as const;

const ETIQUETA_SITUACAO: Record<keyof typeof ROTULO_SITUACAO, TomEtiqueta> = {
  pendente: "atencao",
  aceito: "sucesso",
  recusado: "erro",
  cancelado: "discreta",
};

export default async function PaginaAguardando() {
  const perfil = await exigirAcesso("/aguardando-aprovacao");
  const [pedidos, ativos] = await Promise.all([listarMeusPedidos(), listarMinisteriosAtivos()]);

  // Só oferece os ministérios que ainda não têm pedido pendente.
  const comPedidoPendente = new Set(pedidos.filter((p) => p.situacao === "pendente").map((p) => p.ministerio_id));
  const disponiveis = ativos.filter((m) => !comPedidoPendente.has(m.id));

  return (
    <TelaSituacao
      titulo="Aguardando aprovação"
      icone="relogio"
      rodape={
        <>
          {pedidos.length > 0 && (
            <section aria-labelledby="titulo-pedidos" className="flex flex-col gap-2">
              <h2 id="titulo-pedidos" className="text-[19px] leading-snug">
                Ministérios que você pediu
              </h2>
              <ul className="flex flex-col gap-2 text-base">
                {pedidos.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 rounded-cartao border border-borda bg-superficie p-3">
                    <span className="font-bold">{p.ministerio_nome}</span>
                    <Etiqueta tom={ETIQUETA_SITUACAO[p.situacao]}>{ROTULO_SITUACAO[p.situacao]}</Etiqueta>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <FormularioPedirMinisterios ministerios={disponiveis} />
        </>
      }
    >
      <p className="text-tinta">Olá, {perfil.nome}! O seu cadastro foi recebido e está aguardando aprovação.</p>
      <p>Você ainda não tem acesso ao conteúdo do app. Assim que for aprovado, é só abrir o app de novo.</p>
      <p>A conta é ativada por um administrador ou quando o líder de um ministério que você pediu aceita o seu pedido.</p>
    </TelaSituacao>
  );
}
