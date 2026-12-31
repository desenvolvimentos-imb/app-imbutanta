"use client";
// "Como a escala é montada" (037): uma linha por regra com o valor ao lado. Tocar abre a folha que muda; vale ao salvar.
import { useActionState, useState } from "react";
import { criarLimite, mudarRegra } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro } from "@/components/MensagemErro";
import { FolhaDeAcoes } from "@/components/base/FolhaDeAcoes";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import type { LinhaDeAjuste } from "@/lib/louvor/ajustes";
import type { EstadoRegra } from "@/lib/louvor/estado";

type Props = { ministerioId: string; numero: number; linhas: LinhaDeAjuste[]; /** Funções que ainda não têm limite próprio. */ funcoesSemLimite: string[] };

export function RegrasDaEscala({ ministerioId, numero, linhas, funcoesSemLimite }: Props) {
  const [aberta, setAberta] = useState<LinhaDeAjuste | "novo" | null>(null);
  const fechar = () => setAberta(null);
  return (
    <>
      <ul className="flex flex-col divide-y divide-linha-suave">
        {linhas.map((l) => (
          <li key={l.codigo}>
            <button type="button" onClick={() => setAberta(l)}
                    className="flex min-h-13 w-full items-center gap-3 rounded-controle py-2 text-left text-base hover:bg-fundo focus-visible:outline-3 focus-visible:outline-marca">
              <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
                <span>{l.titulo}</span>
                <strong>{l.valor}</strong>
              </span>
              <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
            </button>
          </li>
        ))}
      </ul>
      {funcoesSemLimite.length > 0 && (
        <button type="button" onClick={() => setAberta("novo")} className={`${classesBotao("link")} self-start`}>Adicionar limite para uma função</button>
      )}
      <FolhaDeAcoes aberta={aberta !== null} titulo={aberta === "novo" ? "Limite para uma função" : (aberta?.titulo ?? "")} aoFechar={fechar}>
        {aberta === "novo" && <NovoLimite ministerioId={ministerioId} numero={numero} funcoes={funcoesSemLimite} aoSalvar={fechar} />}
        {aberta && aberta !== "novo" && <MudarRegra key={aberta.codigo} ministerioId={ministerioId} numero={numero} linha={aberta} aoSalvar={fechar} />}
      </FolhaDeAcoes>
    </>
  );
}

const fechandoAoSalvar = (acao: typeof mudarRegra, aoSalvar: () => void) => async (anterior: EstadoRegra, formData: FormData) => {
  const r = await acao(anterior, formData);
  if (!r.erro) aoSalvar();
  return r;
};

function Escolha({ nome, rotulo, valor, opcoes }: { nome: string; rotulo: string; valor: string; opcoes: { valor: string; rotulo: string }[] }) {
  // Controlado: o formulário limpa os campos depois da ação, e um erro apagaria a escolha.
  const [atual, setAtual] = useState(valor);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`regra-${nome}`} className={CLASSES_ROTULO}>{rotulo}</label>
      <select id={`regra-${nome}`} name={nome} value={atual} onChange={(e) => setAtual(e.target.value)} className={CLASSES_CAMPO}>
        {opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
      </select>
    </div>
  );
}

function MudarRegra({ ministerioId, numero, linha, aoSalvar }: { ministerioId: string; numero: number; linha: LinhaDeAjuste; aoSalvar: () => void }) {
  const [estado, acao] = useActionState<EstadoRegra, FormData>(fechandoAoSalvar(mudarRegra, aoSalvar), {});
  const ids = (
    <>
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="numero" value={numero} />
      <input type="hidden" name="codigo" value={linha.codigo} />
    </>
  );
  return (
    <div className="flex flex-col gap-4">
      <form action={acao} className="flex flex-col gap-4">
        {ids}
        {linha.campos.map((c) => <Escolha key={c.nome} {...c} />)}
        <MensagemErro texto={estado.erro} />
        <p className="text-base text-tinta-suave">Vale a partir da próxima montagem. As escalas já montadas não mudam.</p>
        <BotaoEnviar tamanho="formulario">Salvar</BotaoEnviar>
      </form>
      {linha.podeTirar && (
        <form action={acao}>
          {ids}
          <input type="hidden" name="ativa" value="0" />
          <BotaoEnviar variante="secundario" textoEnviando="Tirando...">Tirar este limite</BotaoEnviar>
        </form>
      )}
    </div>
  );
}

function NovoLimite({ ministerioId, numero, funcoes, aoSalvar }: { ministerioId: string; numero: number; funcoes: string[]; aoSalvar: () => void }) {
  const [estado, acao] = useActionState<EstadoRegra, FormData>(fechandoAoSalvar(criarLimite, aoSalvar), {});
  return (
    <form action={acao} className="flex flex-col gap-4">
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="numero" value={numero} />
      <Escolha nome="funcao" rotulo="Quem tem a função" valor="" opcoes={[{ valor: "", rotulo: "Escolha uma função" }, ...funcoes.map((f) => ({ valor: f, rotulo: f }))]} />
      <Escolha nome="maximo_por_mes" rotulo="Serve até" valor="1" opcoes={[1, 2, 3, 4, 5].map((q) => ({ valor: String(q), rotulo: q === 1 ? "1 vez no mês" : `${q} vezes no mês` }))} />
      <MensagemErro texto={estado.erro} />
      <BotaoEnviar tamanho="formulario">Salvar</BotaoEnviar>
    </form>
  );
}
