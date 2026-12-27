"use client";
// Montar a folha: pregação e ordem do culto, num salvar só (032). A ordem pode começar de um modelo ou de um culto anterior.
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { salvarFolha, salvarModelo } from "@/app/(app)/cultos/acoes-folha";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { Campo } from "@/components/Campo";
import { CampoPessoa } from "@/components/cultos/CampoPessoa";
import { EditorDeMomentos } from "@/components/cultos/EditorDeMomentos";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import { dataCurta } from "@/lib/agenda/formatar";
import { editavelDoItem, editavelDoMomento, lerMomentos, LIMITES_FOLHA, type ApoioDaFolha, type Folha } from "@/lib/cultos/folha";

const SEM_CONEXAO = "Sem conexão. Verifique a internet e tente de novo. Nada do que você escreveu foi perdido.";

export function FormularioFolha({ culto, folha, apoio, depois }: { culto: string; folha: Folha; apoio: ApoioDaFolha; /** Para onde ir ao salvar. */ depois: string }) {
  const roteador = useRouter();
  const [momentos, setMomentos] = useState(() => folha.momentos.map(editavelDoMomento));
  const [pregador, setPregador] = useState({ id: folha.pregacao.pregador_id ?? "", nome: folha.pregacao.pregador_id ? "" : folha.pregacao.pregador });
  const [fonte, setFonte] = useState("");
  const [nomeModelo, setNomeModelo] = useState("");
  const [ocupado, setOcupado] = useState<"" | "folha" | "modelo">("");
  const [erro, setErro] = useState<string>();
  const [infoModelo, setInfoModelo] = useState<string>();
  const [erroModelo, setErroModelo] = useState<string>();

  // Quem já está na folha continua na lista de escolha, mesmo que não seja mais elegível.
  const pessoas = [...apoio.pessoas];
  for (const p of [{ id: folha.pregacao.pregador_id, nome: folha.pregacao.pregador }, ...folha.momentos.map((m) => ({ id: m.responsavel_id, nome: m.responsavel }))])
    if (p.id && !pessoas.some((x) => x.id === p.id)) pessoas.push({ id: p.id, nome: p.nome });

  function usarFonte() {
    const itens = [...apoio.modelos, ...apoio.anteriores].find((f) => f.id === fonte)?.itens;
    if (itens) setMomentos(itens.map(editavelDoItem));
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado) return;
    const dados = new FormData(e.currentTarget);
    const lidos = lerMomentos(momentos);
    if (!lidos.ok) return setErro(lidos.erro);
    const texto = (nome: string) => String(dados.get(nome) ?? "").trim();
    setErro(undefined);
    setOcupado("folha");
    try {
      const r = await salvarFolha({
        culto, versao: folha.versao, momentos: lidos.momentos,
        pregacao: { pregador_id: pregador.id || null, pregador_nome: pregador.nome.trim(), tema: texto("tema"), texto_base: texto("texto_base"), serie: texto("serie") },
      });
      if (!r.ok) return setErro(r.erro);
      roteador.push(depois);
      roteador.refresh();
    } catch {
      setErro(SEM_CONEXAO);
    } finally {
      setOcupado("");
    }
  }

  async function guardarModelo() {
    const lidos = lerMomentos(momentos);
    setInfoModelo(undefined);
    setErroModelo(undefined);
    if (!lidos.ok) return setErroModelo(lidos.erro);
    setOcupado("modelo");
    try {
      const r = await salvarModelo({ id: null, nome: nomeModelo, itens: lidos.momentos.map(({ titulo, duracao_min, observacao }) => ({ titulo, duracao_min, observacao })) });
      if (!r.ok) return setErroModelo(r.erro);
      setInfoModelo(`Modelo “${nomeModelo.trim()}” salvo.`);
      setNomeModelo("");
    } catch {
      setErroModelo(SEM_CONEXAO);
    } finally {
      setOcupado("");
    }
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-6">
      <section aria-labelledby="titulo-pregacao" className="flex flex-col gap-4">
        <h2 id="titulo-pregacao" className="font-titulo text-xl font-extrabold text-tinta">Pregação</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          <CampoPessoa idCampo="pregador" rotulo="Quem prega" pessoas={pessoas} valor={pregador} aoMudar={setPregador} />
          <Campo nome="tema" rotulo="Tema (opcional)" obrigatorio={false} maxLength={LIMITES_FOLHA.tema} defaultValue={folha.pregacao.tema} />
          <Campo nome="texto_base" rotulo="Texto bíblico (opcional)" tipo="prosa" obrigatorio={false} maxLength={LIMITES_FOLHA.textoBase} defaultValue={folha.pregacao.texto_base} dica="Ex.: Romanos 8.1-4" />
          <Campo nome="serie" rotulo="Série (opcional)" obrigatorio={false} maxLength={LIMITES_FOLHA.serie} defaultValue={folha.pregacao.serie} />
        </div>
      </section>

      <section aria-labelledby="titulo-ordem" className="flex flex-col gap-4">
        <h2 id="titulo-ordem" className="font-titulo text-xl font-extrabold text-tinta">Ordem do culto</h2>
        {apoio.modelos.length + apoio.anteriores.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="fonte" className={CLASSES_ROTULO}>Começar de um modelo ou de um culto anterior</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select id="fonte" value={fonte} onChange={(e) => setFonte(e.target.value)} aria-describedby="fonte-dica" className={CLASSES_CAMPO}>
                <option value="">Escolha</option>
                {apoio.modelos.length > 0 && <optgroup label="Modelos">{apoio.modelos.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</optgroup>}
                {apoio.anteriores.length > 0 && <optgroup label="Cultos anteriores">{apoio.anteriores.map((c) => <option key={c.id} value={c.id}>{c.titulo}, {dataCurta(c.data)}</option>)}</optgroup>}
              </select>
              <button type="button" disabled={!fonte} onClick={usarFonte} className={`${classesBotao("secundario")} sm:!w-auto sm:shrink-0 sm:px-8`}>Usar esta ordem</button>
            </div>
            <p id="fonte-dica" className={CLASSES_DICA}>Troca os momentos abaixo; os responsáveis não são copiados. Só vale depois de salvar.</p>
          </div>
        )}
        <EditorDeMomentos momentos={momentos} aoMudar={setMomentos} pessoas={pessoas} />
        <details className="rounded-cartao border border-borda bg-superficie p-4">
          <summary className="min-h-11 cursor-pointer content-center font-bold text-marca">Guardar esta ordem como modelo</summary>
          <div className="mt-3 flex flex-col gap-3">
            <MensagemErro texto={erroModelo} />
            <MensagemInfo texto={infoModelo} />
            <label htmlFor="nome-modelo" className={CLASSES_ROTULO}>Nome do modelo</label>
            <input id="nome-modelo" value={nomeModelo} maxLength={LIMITES_FOLHA.nomeModelo} onChange={(e) => setNomeModelo(e.target.value)} placeholder="Ex.: Santa Ceia" className={CLASSES_CAMPO} />
            <BotaoDeAcao variante="secundario" ocupado={ocupado === "modelo"} onClick={guardarModelo} className="sm:!w-auto sm:self-start sm:px-8">Salvar modelo</BotaoDeAcao>
          </div>
        </details>
      </section>

      <MensagemErro texto={erro} />
      <BarraDeAcao>
        <BotaoDeAcao type="submit" tamanho="formulario" ocupado={ocupado === "folha"}>Salvar</BotaoDeAcao>
      </BarraDeAcao>
    </form>
  );
}
