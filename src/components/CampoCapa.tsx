"use client";
// A capa do estudo (opcional): "Escolher capa", preparo no navegador (reduz para JPEG, com miniatura), prévia, descrição
// OBRIGATÓRIA, "Trocar" e "Remover". A capa nova fica só no navegador até o Salvar (`imagens.locais`) e conta no limite de
// fotos do estudo.
import { useRef, useState } from "react";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import type { Aplicar, ImagensDoEditor } from "@/components/EditorBlocos";
import { definirCapa, type ImagemEditor } from "@/lib/estudos/editor";
import { conferirArquivoOriginal, reduzirCapa } from "@/lib/estudos/imagem";
import { MAX_DESCRICAO } from "@/lib/estudos/validacao";

export function CampoCapa({ capa, aplicar, imagens, erro }: { capa: ImagemEditor | null; aplicar: Aplicar; imagens: ImagensDoEditor; erro?: string }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [preparando, setPreparando] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  async function escolher(arquivo: File | undefined) {
    if (entrada.current) entrada.current.value = "";
    if (!arquivo) return;
    setErroLocal(null);
    const conferido = conferirArquivoOriginal(arquivo.type, arquivo.size);
    if (!conferido.ok) {
      setErroLocal(conferido.mensagem);
      return;
    }
    setPreparando(true);
    imagens.aoPreparar(true);
    try {
      const { leitura, miniatura, largura, altura } = await reduzirCapa(arquivo);
      const imagemId = crypto.randomUUID();
      imagens.registrar(imagemId, { papel: "capa", leitura, miniatura, largura, altura });
      liberar(capa);
      aplicar((e) => definirCapa(e, { imagemId, descricao: capa?.descricao ?? "", previaUrl: URL.createObjectURL(miniatura) }));
    } catch (e) {
      setErroLocal(e instanceof Error ? e.message : "Não foi possível preparar a imagem.");
    } finally {
      setPreparando(false);
      imagens.aoPreparar(false);
    }
  }

  function liberar(atual: ImagemEditor | null) {
    if (!atual) return;
    if (atual.previaUrl?.startsWith("blob:")) URL.revokeObjectURL(atual.previaUrl);
    imagens.esquecer(atual.imagemId);
  }

  const mensagem = erroLocal ?? erro;
  // Trocar a capa não usa uma vaga nova; escolher a primeira, sim.
  const semVaga = capa === null && imagens.vagas <= 0;

  return (
    <fieldset className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
      <legend className="px-1 font-titulo text-base font-extrabold text-tinta">Capa (opcional)</legend>

      <input
        ref={entrada}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-label="Arquivo da capa"
        onChange={(e) => void escolher(e.currentTarget.files?.[0])}
      />

      {preparando && (
        <p role="status" className="text-base text-tinta-suave">
          Preparando a capa…
        </p>
      )}

      {capa && (
        <>
          {capa.previaUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) ou rota autenticada
            <img
              src={capa.previaUrl}
              alt={capa.descricao ? `Prévia da capa: ${capa.descricao}` : "Prévia da capa"}
              className="moldura-de-foto max-h-48 w-auto self-start rounded-controle border border-borda object-contain"
            />
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="capa-descricao" className={CLASSES_ROTULO}>
              Descrição da capa (para quem usa leitor de tela)
            </label>
            <input
              id="capa-descricao"
              type="text"
              required
              maxLength={MAX_DESCRICAO}
              value={capa.descricao}
              onChange={(e) => {
                const descricao = e.currentTarget.value;
                aplicar((s) => (s.capa ? definirCapa(s, { ...s.capa, descricao }) : s));
              }}
              aria-invalid={mensagem ? true : undefined}
              aria-describedby={mensagem ? "capa-erro" : undefined}
              className={CLASSES_CAMPO}
            />
          </div>
        </>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:[&>*]:!w-auto sm:[&>*]:px-5">
        <button type="button" className={classesBotao("secundario")} disabled={preparando || semVaga} onClick={() => entrada.current?.click()}>
          {capa ? "Trocar capa" : "Escolher capa"}
        </button>
        {capa && (
          <button
            type="button"
            className={classesBotao("secundario")}
            disabled={preparando}
            onClick={() => {
              liberar(capa);
              aplicar((e) => definirCapa(e, null));
            }}
          >
            Remover capa
          </button>
        )}
      </div>
      {semVaga && <p className="text-sm text-tinta-suave">O limite de fotos do estudo foi atingido; remova uma foto para usar uma capa.</p>}
      {mensagem && (
        <p id="capa-erro" role="alert" className={CLASSES_ERRO}>
          {mensagem}
        </p>
      )}
    </fieldset>
  );
}
