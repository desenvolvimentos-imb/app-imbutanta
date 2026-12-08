// Uma seção de "Meus dados": título, para que serve, os dados e como corrigir ou apagar (RF-002, RF-004, RF-006). Componente de servidor, sem
// JavaScript no navegador. Pares rótulo/valor em listas de definição; várias linhas viram uma lista de cartões (cabe em celular sem rolagem lateral).
import type { Bloco, SecaoDoc } from "@/lib/meus-dados/tipos";

function BlocoDeDados({ bloco, secaoVazia, mostrarTitulo }: { bloco: Bloco; secaoVazia: boolean; mostrarTitulo: boolean }) {
  const titulo = mostrarTitulo ? <h3 className="text-base font-semibold text-slate-900">{bloco.titulo}</h3> : null;
  if (bloco.itens.length === 0) {
    return (
      <div className="flex flex-col gap-1">
        {titulo}
        <p className="text-slate-800">{secaoVazia ? "Não há nada registrado nesta seção." : bloco.vazio}</p>
      </div>
    );
  }
  if (bloco.tipo === "registro") {
    return (
      <div className="flex flex-col gap-2">
        {titulo}
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {bloco.itens[0].map((c) => (
            <div key={c.chave}>
              <dt className="text-sm text-slate-700">{c.rotulo}</dt>
              <dd className="break-words text-lg">{c.valor}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {titulo}
      <ul className="flex flex-col gap-2">
        {bloco.itens.map((item, i) => (
          <li key={i} className="rounded-lg bg-slate-100 p-3">
            <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {item.map((c) => (
                <div key={c.chave}>
                  <dt className="text-sm text-slate-700">{c.rotulo}</dt>
                  <dd className="break-words">{c.valor}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SecaoMeusDados({ secao }: { secao: SecaoDoc }) {
  const id = `secao-${secao.id}`;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 rounded-lg border border-slate-300 p-4">
      <h2 id={id} className="text-xl font-semibold">
        {secao.titulo}
      </h2>
      <p className="text-base text-slate-800">
        <strong>Para que serve:</strong> {secao.paraQueServe}
      </p>
      {secao.blocos.map((b) => (
        <BlocoDeDados key={b.chave} bloco={b} secaoVazia={secao.vazia} mostrarTitulo={secao.blocos.length > 1 || b.tipo === "lista"} />
      ))}
      <p className="text-base text-slate-800">
        <strong>Como corrigir ou apagar:</strong> {secao.comoCorrigirOuApagar}
      </p>
    </section>
  );
}
