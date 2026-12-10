"use client";
// Imagem do informativo: "Escolher imagem", preparo no navegador (reduz para JPEG), prévia, descrição
// OBRIGATÓRIA, "Trocar" e "Remover". O estado fica no formulário (`EstadoImagem`) e vai no envio; assim a
// imagem sobrevive a um erro de validação sem a pessoa precisar escolhê-la de novo.
import { useEffect, useRef, useState } from "react";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { conferirArquivoOriginal, reduzirImagem } from "@/lib/informativos/imagem";
import { MAX_DESCRICAO_IMAGEM } from "@/lib/informativos/validacao";

export type EstadoImagem = {
  /** "manter" = não mexe no que já está; "substituir" = enviar a nova; "remover" = apagar a atual. */
  acao: "manter" | "substituir" | "remover";
  leitura?: Blob;
  miniatura?: Blob;
  alt: string;
};

export type ImagemAtual = { id: string; alt: string; versao: string } | null;

const BOTAO = `${classesBotao("secundario")} !w-auto min-h-11 px-4`;

export function CampoImagem({
  atual,
  valor,
  aoMudar,
  aoPreparar,
  erro,
}: {
  atual: ImagemAtual;
  valor: EstadoImagem;
  aoMudar: (v: EstadoImagem) => void;
  /** Avisa o formulário enquanto a imagem é preparada (para não enviar no meio). */
  aoPreparar?: (preparando: boolean) => void;
  erro?: string;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [preparando, setPreparando] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);

  // A prévia da imagem nova é um endereço local (blob:), criado ao preparar a imagem e liberado ao trocar,
  // remover ou sair da tela.
  const urlAtual = useRef<string | null>(null);
  useEffect(() => () => {
    if (urlAtual.current) URL.revokeObjectURL(urlAtual.current);
  }, []);

  function trocarPrevia(blob: Blob | null) {
    if (urlAtual.current) URL.revokeObjectURL(urlAtual.current);
    urlAtual.current = blob ? URL.createObjectURL(blob) : null;
    setPrevia(urlAtual.current);
  }

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setErroLocal(null);
    const conferido = conferirArquivoOriginal(arquivo.type, arquivo.size);
    if (!conferido.ok) {
      setErroLocal(conferido.mensagem);
      if (entrada.current) entrada.current.value = "";
      return;
    }
    setPreparando(true);
    aoPreparar?.(true);
    try {
      const { leitura, miniatura } = await reduzirImagem(arquivo);
      trocarPrevia(miniatura);
      aoMudar({ acao: "substituir", leitura, miniatura, alt: valor.alt || (atual && valor.acao !== "remover" ? atual.alt : "") });
    } catch (e) {
      setErroLocal(e instanceof Error ? e.message : "Não foi possível preparar a imagem.");
    } finally {
      setPreparando(false);
      aoPreparar?.(false);
      if (entrada.current) entrada.current.value = "";
    }
  }

  const temImagem = valor.acao === "substituir" || (valor.acao === "manter" && atual !== null);
  const mensagem = erroLocal ?? erro;
  const urlDaImagemAtual = atual ? `/informativos/${atual.id}/imagem?t=miniatura&v=${encodeURIComponent(atual.versao)}` : null;

  return (
    <fieldset className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
      <legend className="px-1 font-titulo text-base font-extrabold text-tinta">Imagem (opcional)</legend>

      <input
        ref={entrada}
        id="imagem-arquivo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-label="Arquivo da imagem"
        onChange={(e) => void escolher(e.currentTarget.files?.[0])}
      />

      {preparando && (
        <p role="status" className="text-base text-tinta-suave">
          Preparando a imagem…
        </p>
      )}

      {temImagem && (
        // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) ou rota autenticada
        <img
          src={previa ?? urlDaImagemAtual ?? undefined}
          alt={valor.alt ? `Prévia: ${valor.alt}` : "Prévia da imagem"}
          className="max-h-48 w-auto self-start rounded-controle border border-borda object-contain"
        />
      )}

      {temImagem && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="imagem_alt" className={CLASSES_ROTULO}>
            Descrição da imagem (para quem usa leitor de tela)
          </label>
          <input
            id="imagem_alt"
            name="imagem_alt"
            type="text"
            required
            maxLength={MAX_DESCRICAO_IMAGEM}
            value={valor.alt}
            onChange={(e) => aoMudar({ ...valor, alt: e.currentTarget.value })}
            aria-invalid={mensagem ? true : undefined}
            aria-describedby={mensagem ? "imagem-erro" : undefined}
            className={CLASSES_CAMPO}
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className={BOTAO} disabled={preparando} onClick={() => entrada.current?.click()}>
          {temImagem ? "Trocar imagem" : "Escolher imagem"}
        </button>
        {temImagem && (
          <button
            type="button"
            className={BOTAO}
            disabled={preparando}
            onClick={() => {
              trocarPrevia(null);
              aoMudar({ acao: atual ? "remover" : "manter", alt: "" });
            }}
          >
            Remover imagem
          </button>
        )}
      </div>

      {valor.acao === "remover" && (
        <p role="status" className="text-sm text-tinta-suave">
          A imagem será removida quando você salvar.
        </p>
      )}
      {mensagem && (
        <p id="imagem-erro" role="alert" className={CLASSES_ERRO}>
          {mensagem}
        </p>
      )}
    </fieldset>
  );
}
