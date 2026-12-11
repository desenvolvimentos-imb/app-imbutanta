"use client";
// Formulário de criar e editar evento (feature 024). Os campos são CONTROLADOS: um erro do servidor nunca apaga o que foi digitado, e a prévia usa o que
// está na tela. Em evento que se repete, a edição pergunta o escopo: "Só esta ocorrência" (data, horário e local) ou "Todas" (a partir de hoje; a frequência
// e o dia não mudam). Quem confere de verdade é o banco; aqui só se avisa antes (`validarEvento`).
import Link from "next/link";
import { useActionState, useState } from "react";
import { criarEvento, editarEvento } from "@/app/(app)/agenda/acoes";
import { Opcao } from "@/components/base/Opcao";
import { BotaoEnviar } from "@/components/Botao";
import { CampoRepeticao } from "@/components/CampoRepeticao";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemAtencao, MensagemErro } from "@/components/MensagemErro";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import { FormularioEmSecoes, SecaoDeFormulario } from "@/components/padroes/FormularioEmSecoes";
import { PreviaEvento, type DadosDaPrevia } from "@/components/PreviaEvento";
import type { EstadoEvento } from "@/lib/agenda/estado";
import { MAX_DESCRICAO, MAX_LINK, MAX_LOCAL, MAX_TITULO } from "@/lib/agenda/limites";
import { DADOS_DO_TIPO, TIPOS_DE_EVENTO, type Ocorrencia, type Repeticao, type TipoEvento } from "@/lib/agenda/tipos";

type Props = { modo: "criar"; ministerios: { id: string; nome: string }[]; igrejaToda: boolean; o?: undefined } | { modo: "editar"; o: Ocorrencia; ministerios?: undefined; igrejaToda?: undefined };

type Valores = {
  titulo: string;
  tipo: string;
  data: string;
  hora_inicio: string;
  hora_fim: string;
  dia_inteiro: boolean;
  local: string;
  link: string;
  descricao: string;
  ministerio: string;
  so_lideranca: boolean;
  permite_reacoes: boolean;
  pede_presenca: boolean;
  avisar: boolean;
  repeticao: string;
  repete_ate: string;
  escopo: "esta" | "todas";
};

const hora = (h: string | null) => (h ? h.slice(0, 5) : "");

function iniciais(props: Props, v?: Record<string, string>): Valores {
  const o = props.o;
  const b = (nome: string, padrao: boolean) => (v ? v[nome] === "on" : padrao);
  return {
    titulo: v?.titulo ?? o?.titulo ?? "",
    tipo: v?.tipo ?? o?.tipo ?? "reuniao",
    data: v?.data ?? o?.data ?? "",
    hora_inicio: v?.hora_inicio ?? hora(o?.hora_inicio ?? null),
    hora_fim: v?.hora_fim ?? hora(o?.hora_fim ?? null),
    dia_inteiro: b("dia_inteiro", o?.dia_inteiro ?? false),
    local: v?.local ?? o?.local ?? "",
    link: v?.link ?? o?.link ?? "",
    descricao: v?.descricao ?? o?.descricao ?? "",
    ministerio: v?.ministerio ?? (props.modo === "criar" && !props.igrejaToda && props.ministerios.length === 1 ? props.ministerios[0].id : ""),
    so_lideranca: b("so_lideranca", o?.so_lideranca ?? false),
    permite_reacoes: b("permite_reacoes", o?.permite_reacoes ?? true),
    pede_presenca: b("pede_presenca", o?.pede_presenca ?? false),
    avisar: b("avisar", false),
    repeticao: v?.repeticao ?? o?.repeticao ?? "nao_repete",
    repete_ate: v?.repete_ate ?? o?.repete_ate ?? "",
    escopo: v?.escopo === "esta" ? "esta" : "todas",
  };
}

export function FormularioEvento(props: Props) {
  const { modo, o } = props;
  const [estado, acao] = useActionState<EstadoEvento, FormData>(modo === "criar" ? criarEvento : editarEvento, {});
  const [v, setV] = useState<Valores>(() => iniciais(props, undefined));
  const [versao, setVersao] = useState(o?.versao ?? 0);
  const [previa, setPrevia] = useState(false);
  // Conflito de versão: guarda a versão atual do banco para o "Salvar mesmo assim" (sem perder o que foi digitado).
  if (estado.versaoAtual && estado.versaoAtual !== versao) setVersao(estado.versaoAtual);
  const erros = estado.erros ?? {};
  const muda = <K extends keyof Valores>(campo: K, valor: Valores[K]) => setV((a) => ({ ...a, [campo]: valor }));

  const repetindo = modo === "editar" && o.repeticao !== "nao_repete";
  const soEsta = repetindo && v.escopo === "esta";
  const emTodas = repetindo && v.escopo === "todas";
  // "Só esta ocorrência" muda data, horário e local; o resto é da série e fica travado (enviado de volta como veio).
  const trava = soEsta;
  const nomeDoMinisterio = modo === "criar" ? (props.ministerios.find((m) => m.id === v.ministerio)?.nome ?? (v.ministerio === "igreja" ? null : null)) : o.ministerio_nome;

  const dadosDaPrevia: DadosDaPrevia = {
    titulo: v.titulo.trim() || "(sem título)",
    tipo: (TIPOS_DE_EVENTO as readonly string[]).includes(v.tipo) ? (v.tipo as TipoEvento) : "outro",
    data: v.data || "0000-00-00",
    hora_inicio: v.dia_inteiro ? null : v.hora_inicio || null,
    hora_fim: v.dia_inteiro ? null : v.hora_fim || null,
    dia_inteiro: v.dia_inteiro,
    local: v.local.trim() || null,
    link: v.link.trim() || null,
    descricao: v.descricao || null,
    ministerio_nome: nomeDoMinisterio,
    repeticao: v.repeticao as Repeticao,
    so_lideranca: v.so_lideranca,
  };

  const campoDeTexto = (nome: "titulo" | "local" | "link", rotulo: string, max: number, opcional = false) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={nome} className={CLASSES_ROTULO}>
        {rotulo}
        {opcional ? " (opcional)" : ""}
      </label>
      <input
        id={nome}
        name={nome}
        type={nome === "link" ? "url" : "text"}
        required={!opcional}
        maxLength={max}
        value={v[nome]}
        disabled={trava && nome !== "local"}
        onChange={(e) => muda(nome, e.currentTarget.value)}
        aria-invalid={erros[nome] ? true : undefined}
        aria-describedby={erros[nome] ? `${nome}-erro` : `${nome}-contador`}
        className={CLASSES_CAMPO}
      />
      <p id={`${nome}-contador`} className={CLASSES_DICA} aria-live="polite">
        {v[nome].length} de {max}
      </p>
      {erros[nome] && (
        <p id={`${nome}-erro`} className={CLASSES_ERRO}>
          {erros[nome]}
        </p>
      )}
    </div>
  );

  return (
    <form action={acao} noValidate className="flex flex-col gap-5">
      <MensagemErro texto={estado.erro} />
      {estado.versaoAtual && (
        <div className="flex flex-col gap-2">
          <MensagemAtencao texto="O que você digitou continua aqui. Escolha: ver a versão atual em outra aba ou salvar o seu texto por cima." />
          {o && (
            <Link href={`/agenda/${o.ocorrencia_id}`} target="_blank" className={`${classesBotao("secundario")} sm:!w-auto sm:self-start sm:px-6`}>
              Ver a versão atual
            </Link>
          )}
        </div>
      )}
      {modo === "editar" && (
        <>
          <input type="hidden" name="evento" value={o.evento_id} />
          <input type="hidden" name="ocorrencia" value={o.ocorrencia_id} />
          <input type="hidden" name="versao" value={versao} />
        </>
      )}
      <p className="rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-sm text-atencao-texto">
        Não escreva dados pessoais de outras pessoas, principalmente de crianças (nome completo, telefone, endereço, fotos). Todos que veem o evento leem a descrição.
      </p>

      {repetindo && (
        <fieldset className="flex flex-col gap-2 rounded-cartao border border-borda bg-superficie p-4">
          <legend className="px-1 font-titulo text-lg font-extrabold text-tinta">O que você quer editar?</legend>
          <Opcao tipo="radio" name="escopo" value="todas" checked={v.escopo === "todas"} onChange={() => muda("escopo", "todas")} rotulo="Todas as ocorrências" dica="Vale daqui para a frente. Reações e respostas de datas que já passaram ficam como estão." />
          <Opcao tipo="radio" name="escopo" value="esta" checked={v.escopo === "esta"} onChange={() => muda("escopo", "esta")} rotulo="Só esta ocorrência" dica="Muda só esta data, horário e local. Os outros dias não mudam." />
        </fieldset>
      )}

      <FormularioEmSecoes>
        <SecaoDeFormulario>
          {campoDeTexto("titulo", "Título", MAX_TITULO)}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="tipo" className={CLASSES_ROTULO}>
              Tipo
            </label>
            <select id="tipo" name="tipo" value={v.tipo} disabled={trava} onChange={(e) => muda("tipo", e.currentTarget.value)} className={CLASSES_CAMPO}>
              {TIPOS_DE_EVENTO.map((t) => (
                <option key={t} value={t}>
                  {DADOS_DO_TIPO[t].simbolo} {DADOS_DO_TIPO[t].rotulo}
                </option>
              ))}
            </select>
            {erros.tipo && <p className={CLASSES_ERRO}>{erros.tipo}</p>}
          </div>
          {modo === "criar" ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ministerio" className={CLASSES_ROTULO}>
                Ministério
              </label>
              <select id="ministerio" name="ministerio" value={v.ministerio} onChange={(e) => muda("ministerio", e.currentTarget.value)} aria-invalid={erros.ministerio ? true : undefined} aria-describedby={erros.ministerio ? "ministerio-erro" : undefined} className={CLASSES_CAMPO}>
                <option value="" disabled>
                  Escolha…
                </option>
                {props.igrejaToda && <option value="igreja">Igreja toda</option>}
                {props.ministerios.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
              {erros.ministerio && (
                <p id="ministerio-erro" className={CLASSES_ERRO}>
                  {erros.ministerio}
                </p>
              )}
            </div>
          ) : (
            <div>
              <p className={CLASSES_ROTULO}>Ministério</p>
              <p className="text-base text-tinta">{o.ministerio_nome ?? "Igreja toda"}</p>
              <p className={CLASSES_DICA}>O ministério não muda depois de criado.</p>
            </div>
          )}
        </SecaoDeFormulario>

        <SecaoDeFormulario>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="data" className={CLASSES_ROTULO}>
              {emTodas ? "Data desta ocorrência" : repetindo ? "Data desta ocorrência" : "Data"}
            </label>
            <input id="data" name="data" type="date" required value={v.data} readOnly={emTodas} onChange={(e) => muda("data", e.currentTarget.value)} aria-invalid={erros.data ? true : undefined} aria-describedby={erros.data ? "data-erro" : undefined} className={CLASSES_CAMPO} />
            {emTodas && <p className={CLASSES_DICA}>Em &quot;Todas&quot; o dia não muda.</p>}
            {erros.data && (
              <p id="data-erro" className={CLASSES_ERRO}>
                {erros.data}
              </p>
            )}
          </div>
          <Opcao tipo="caixa" name="dia_inteiro" checked={v.dia_inteiro} onChange={(e) => muda("dia_inteiro", e.currentTarget.checked)} rotulo="Dia inteiro" />
          {!v.dia_inteiro && (
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="hora_inicio" className={CLASSES_ROTULO}>
                  Início
                </label>
                <input id="hora_inicio" name="hora_inicio" type="time" value={v.hora_inicio} onChange={(e) => muda("hora_inicio", e.currentTarget.value)} aria-invalid={erros.horario ? true : undefined} aria-describedby={erros.horario ? "horario-erro" : undefined} className={CLASSES_CAMPO} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="hora_fim" className={CLASSES_ROTULO}>
                  Fim (opcional)
                </label>
                <input id="hora_fim" name="hora_fim" type="time" value={v.hora_fim} onChange={(e) => muda("hora_fim", e.currentTarget.value)} className={CLASSES_CAMPO} />
              </div>
            </div>
          )}
          {erros.horario && (
            <p id="horario-erro" className={CLASSES_ERRO}>
              {erros.horario}
            </p>
          )}
          {campoDeTexto("local", "Local", MAX_LOCAL, true)}
        </SecaoDeFormulario>

        {(modo === "criar" || repetindo) && (
          <SecaoDeFormulario larga>
            {soEsta ? (
              <>
                <input type="hidden" name="repeticao" value={v.repeticao} />
                <input type="hidden" name="repete_ate" value={v.repete_ate} />
              </>
            ) : (
              <CampoRepeticao
                data={v.data}
                repeticao={v.repeticao as Repeticao}
                repeteAte={v.repete_ate}
                somenteLeitura={emTodas}
                erroRepeteAte={erros.repeteAte}
                aoMudar={(campo, valor) => muda(campo, valor)}
              />
            )}
          </SecaoDeFormulario>
        )}

        <SecaoDeFormulario larga>
          {campoDeTexto("link", "Link", MAX_LINK, true)}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="descricao" className={CLASSES_ROTULO}>
              Descrição (opcional)
            </label>
            <textarea
              id="descricao"
              name="descricao"
              rows={6}
              maxLength={MAX_DESCRICAO}
              value={v.descricao}
              disabled={trava}
              onChange={(e) => muda("descricao", e.currentTarget.value)}
              aria-invalid={erros.descricao ? true : undefined}
              aria-describedby={erros.descricao ? "descricao-erro" : "descricao-contador"}
              className={`${CLASSES_CAMPO} py-3`}
            />
            <p id="descricao-contador" className={CLASSES_DICA} aria-live="polite">
              {v.descricao.length} de {MAX_DESCRICAO}. Só texto; endereços https:// viram link.
            </p>
            {erros.descricao && (
              <p id="descricao-erro" className={CLASSES_ERRO}>
                {erros.descricao}
              </p>
            )}
          </div>
        </SecaoDeFormulario>

        <SecaoDeFormulario larga>
          <fieldset className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
            <legend className="px-1 font-titulo text-lg font-extrabold text-tinta">Opções</legend>
            <Opcao tipo="caixa" name="so_lideranca" checked={v.so_lideranca} disabled={trava} onChange={(e) => muda("so_lideranca", e.currentTarget.checked)} rotulo="Só liderança" dica="Só administradores e líderes veem este evento." />
            <Opcao tipo="caixa" name="permite_reacoes" checked={v.permite_reacoes} disabled={trava} onChange={(e) => muda("permite_reacoes", e.currentTarget.checked)} rotulo="Permitir reações" />
            <Opcao tipo="caixa" name="pede_presenca" checked={v.pede_presenca} disabled={trava} onChange={(e) => muda("pede_presenca", e.currentTarget.checked)} rotulo="Pedir confirmação de presença" dica="Aparecem os botões Vou e Não vou. Os nomes ficam só com quem gerencia o evento." />
            <Opcao tipo="caixa" name="avisar" checked={v.avisar} onChange={(e) => muda("avisar", e.currentTarget.checked)} rotulo="Avisar a igreja" dica="Cria um aviso no app para quem pode ver o evento. Sem marcar, ninguém é avisado." />
          </fieldset>
        </SecaoDeFormulario>
      </FormularioEmSecoes>

      {/* Campos travados não são enviados pelo navegador: voltam escondidos, com o valor que a série já tem. */}
      {trava && (
        <>
          <input type="hidden" name="titulo" value={v.titulo} />
          <input type="hidden" name="tipo" value={v.tipo} />
          <input type="hidden" name="link" value={v.link} />
          <input type="hidden" name="descricao" value={v.descricao} />
          {v.so_lideranca && <input type="hidden" name="so_lideranca" value="on" />}
          {v.permite_reacoes && <input type="hidden" name="permite_reacoes" value="on" />}
          {v.pede_presenca && <input type="hidden" name="pede_presenca" value="on" />}
        </>
      )}

      {previa && <PreviaEvento dados={dadosDaPrevia} />}

      <BarraDeAcao className="max-lg:[&>*]:!flex-1 max-lg:[&>*]:px-2">
        <BotaoEnviar tamanho="formulario" textoEnviando="Salvando...">
          {estado.versaoAtual ? "Salvar mesmo assim" : modo === "criar" ? "Salvar evento" : "Salvar alterações"}
        </BotaoEnviar>
        <button type="button" onClick={() => setPrevia((p) => !p)} aria-pressed={previa} className={classesBotao("secundario", "formulario")}>
          {previa ? "Esconder prévia" : "Ver prévia"}
        </button>
      </BarraDeAcao>
    </form>
  );
}
