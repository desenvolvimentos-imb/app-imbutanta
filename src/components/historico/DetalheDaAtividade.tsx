// O detalhe de uma atividade (029): quem, quando, onde e o que mudou (antes e depois). Valores sensíveis e textos longos nunca aparecem: só "alterou".
import { dataEHoraDeBrasilia, fraseDaAtividade, nomeDoAutor } from "@/lib/historico/frase";
import { rotuloDaAcao, rotuloDaArea, NOME_CONTA_EXCLUIDA } from "@/lib/historico/rotulos";
import type { LinhaDoHistorico, Mudanca } from "@/lib/historico/tipos";

const PAPEL: Record<string, string> = { administrador: "Administrador", lider: "Líder", membro: "Participante" };

function valor(v: Mudanca["antes"], m: Mudanca): string {
  if (m.pessoa && m.excluida) return NOME_CONTA_EXCLUIDA;
  if (v === null || v === undefined || v === "") return "(vazio)";
  if (v === true) return "Sim";
  if (v === false) return "Não";
  return String(v);
}

function Mudancas({ mudancas }: { mudancas: Mudanca[] }) {
  if (mudancas.length === 0) return null;
  return (
    <section aria-labelledby="titulo-mudancas" className="flex flex-col gap-2">
      <h2 id="titulo-mudancas" className="text-[17px] font-bold">O que mudou</h2>
      <ul className="flex flex-col gap-2">
        {mudancas.map((m, i) => (
          <li key={`${m.campo}-${i}`} className="rounded-cartao border border-borda bg-superficie p-3 text-base">
            <p className="font-semibold">{m.campo}</p>
            {m.oculto ? (
              <p className="text-tinta-suave">Alterou (o valor não é guardado no histórico).</p>
            ) : m.texto ? (
              <p className="text-tinta-suave">Alterou o texto.</p>
            ) : (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                <dt className="text-tinta-suave">Antes</dt>
                <dd className="break-words">{valor(m.antes, m)}</dd>
                <dt className="text-tinta-suave">Depois</dt>
                <dd className="break-words">{valor(m.depois, m)}</dd>
              </dl>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DetalheDaAtividade({ linha }: { linha: LinhaDoHistorico }) {
  const itens: [string, string][] = [
    ["Quando", dataEHoraDeBrasilia(linha.criado_em)],
    ["Quem", `${nomeDoAutor(linha)}${linha.autor_papel && linha.autor_tipo === "pessoa" ? ` (${PAPEL[linha.autor_papel] ?? linha.autor_papel})` : ""}`],
    ["Área", rotuloDaArea(linha.area)],
    ["Ação", rotuloDaAcao(linha.acao)],
  ];
  if (linha.nome_item) itens.push(["Item", linha.nome_item]);
  if (linha.ministerio_nome) itens.push(["Ministério", linha.ministerio_nome]);
  if (linha.aparelho) itens.push(["Aparelho", linha.aparelho === "celular" ? "Celular" : linha.aparelho === "computador" ? "Computador" : "Não identificado"]);
  return (
    <div className="flex flex-col gap-5">
      <p className="text-lg font-semibold">{fraseDaAtividade(linha)}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-cartao border border-borda bg-superficie p-4 text-base">
        {itens.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-tinta-suave">{k}</dt>
            <dd className="break-words font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <Mudancas mudancas={linha.mudancas ?? []} />
    </div>
  );
}
