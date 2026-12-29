"use client";
// Trocar quem serve sem sair do mês (037): cada nome da tabela é um botão que abre UMA folha com quem pode entrar naquela vaga, já com quantas
// vezes a pessoa serviria e o que a troca desfaz. Quem não pode fica recolhido, com a razão. Gravar usa a mesma ação da tela da escala.
import { createContext, useActionState, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { salvarVaga } from "@/app/(app)/ministerios/[id]/escalas/acoes";
import { lerQuemPodeEntrar, type CandidatosDaVaga } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { AlertasVaga } from "@/components/AlertasVaga";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro } from "@/components/MensagemErro";
import { FolhaDeAcoes } from "@/components/base/FolhaDeAcoes";
import type { EstadoVaga } from "@/lib/escalas/estado";

export type VagaAberta = {
  escalaId: string; vagaId: string; funcaoId: string; rotulo: string;
  /** Como a vaga e o dia aparecem na folha: "Teclado", "domingo 21/02". */
  nome: string; dia: string; pessoa: string | null;
};

const Abrir = createContext<((v: VagaAberta) => void) | null>(null);

export function TrocaDePessoa({ ministerioId, children }: { ministerioId: string; children: ReactNode }) {
  const [vaga, setVaga] = useState<VagaAberta | null>(null);
  const fechar = useCallback(() => setVaga(null), []);
  return (
    <Abrir.Provider value={setVaga}>
      {children}
      <FolhaDeAcoes aberta={vaga !== null} titulo={vaga ? `${vaga.nome}, ${vaga.dia}` : ""} aoFechar={fechar}>
        {vaga && <Conteudo key={vaga.vagaId} ministerioId={ministerioId} vaga={vaga} aoFechar={fechar} />}
      </FolhaDeAcoes>
    </Abrir.Provider>
  );
}

export function BotaoDaVaga({ vaga, className, children }: { vaga: VagaAberta; className: string; children: ReactNode }) {
  const abrir = useContext(Abrir);
  return (
    <button type="button" onClick={() => abrir?.(vaga)} aria-label={`${vaga.nome}, ${vaga.dia}: ${vaga.pessoa ?? "falta alguém"}. Trocar`} className={className}>
      {children}
    </button>
  );
}

function Conteudo({ ministerioId, vaga, aoFechar }: { ministerioId: string; vaga: VagaAberta; aoFechar: () => void }) {
  const [lista, setLista] = useState<CandidatosDaVaga | null>(null);
  const [dispensados, setDispensados] = useState<EstadoVaga | null>(null);
  const [estado, acao, gravando] = useActionState<EstadoVaga, FormData>(async (anterior, formData) => {
    const r = await salvarVaga(anterior, formData);
    if (r.info) aoFechar();
    return r;
  }, {});

  useEffect(() => {
    let atual = true;
    lerQuemPodeEntrar(ministerioId, vaga.escalaId, vaga.vagaId)
      .then((r) => { if (atual) setLista(r); })
      .catch(() => { if (atual) setLista({ erro: "Não foi possível carregar a lista agora. Feche e tente de novo." }); });
    return () => { atual = false; };
  }, [ministerioId, vaga.escalaId, vaga.vagaId]);

  const campos = (pessoa: string) => (
    <>
      {Object.entries({ ministerio: ministerioId, escala: vaga.escalaId, vaga: vaga.vagaId, funcao: vaga.funcaoId, rotulo: vaga.rotulo, pessoa, ciente_combinados: "1" })
        .map(([nome, valor]) => <input key={nome} type="hidden" name={nome} value={valor} />)}
    </>
  );
  const alertas = estado !== dispensados ? (estado.alertas ?? []) : [];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-base text-tinta-suave">{vaga.pessoa ? <>Agora: <strong className="text-tinta">{vaga.pessoa}</strong></> : "Ninguém nesta vaga."}</p>
      <MensagemErro texto={estado.erro} />
      {alertas.length > 0 ? (
        <form>
          {campos(estado.valores?.pessoa ?? "")}
          <AlertasVaga alertas={alertas} aoDispensar={() => setDispensados(estado)} aoContinuar={(formData) => { formData.set("ciente", "1"); acao(formData); }} />
        </form>
      ) : lista === null ? (
        <p role="status" className="text-base text-tinta-suave">Procurando quem pode entrar…</p>
      ) : lista.erro ? (
        <MensagemErro texto={lista.erro} />
      ) : (
        <>
          <section className="flex flex-col gap-2">
            <h3 className="font-titulo text-[17px] font-extrabold">Pode entrar</h3>
            {(lista.podem ?? []).length === 0 && <p className="text-base text-tinta-suave">Ninguém mais pode entrar nesta vaga.</p>}
            <ul className="flex flex-col divide-y divide-linha-suave">
              {(lista.podem ?? []).map((p) => (
                <li key={p.pessoaId} className="flex items-center gap-3 py-2.5">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="break-words text-base font-bold">{p.nome}</span>
                    <span className="text-sm text-tinta-suave">
                      {p.passaDoLimite ? `Seria a ${p.vezes}ª vez no mês` : `${p.principal ? "Função principal" : "Função secundária"} · ${p.vezes === 1 ? "serviria 1 vez" : `serviria ${p.vezes} vezes`} no mês`}
                    </span>
                    {p.avisos.map((a) => <span key={a} className="text-sm font-bold text-atencao-texto">{a}</span>)}
                  </span>
                  <form action={acao} className="shrink-0">
                    {campos(p.pessoaId)}
                    <BotaoEnviar variante="secundario" disabled={gravando} aria-label={`Escolher ${p.nome}`} className="w-auto!">Escolher</BotaoEnviar>
                  </form>
                </li>
              ))}
            </ul>
          </section>
          {vaga.pessoa && (
            <form action={acao}>
              {campos("")}
              <BotaoEnviar variante="secundario" disabled={gravando}>Deixar sem ninguém</BotaoEnviar>
            </form>
          )}
          {(lista.naoPodem ?? []).length > 0 && (
            <details>
              <summary className="min-h-11 cursor-pointer text-base font-bold leading-11 text-marca focus-visible:outline-3 focus-visible:outline-marca">Ver quem não pode, e por quê</summary>
              <ul className="flex flex-col gap-1.5 pb-1 text-base">
                {(lista.naoPodem ?? []).map((p) => <li key={p.pessoaId}><strong>{p.nome}</strong> {p.motivo}.</li>)}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}
