"use client";
// O bloco de fotos do editor: "Escolher fotos" (várias de uma vez), preparo no navegador (reduz cada uma para JPEG), e para
// cada foto a prévia, a DESCRIÇÃO obrigatória (texto alternativo, para quem usa leitor de tela), a legenda opcional e os botões
// Subir, Descer e Remover. As fotos novas ficam só no navegador até o Salvar (`imagens.locais`); o limite de fotos é do
// estudo todo, contando a capa (`imagens.vagas` diz quantas ainda cabem).
import { useId, useRef, useState } from "react";
import { classesBotao } from "@/components/estilos-botao";
import type { Aplicar, ImagensDoEditor } from "@/components/EditorBlocos";
import { adicionarFotos, editarFoto, moverFoto, removerFoto, type BlocoEditor, type FotoEditor } from "@/lib/estudos/editor";
import { conferirArquivoOriginal, MAX_FOTOS_POR_ESTUDO, reduzirFoto } from "@/lib/estudos/imagem";
import { MAX_DESCRICAO, MAX_LEGENDA } from "@/lib/estudos/validacao";

type Fotos = Extract<BlocoEditor, { tipo: "fotos" }>;

const CAMPO =
  "min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";
const BOTAO_PEQUENO =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-500 bg-white px-3 text-base font-semibold text-slate-900 hover:bg-slate-100 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60";

export function BlocoFotosEditor({
  bloco,
  numero,
  aplicar,
  imagens,
  erro,
}: {
  bloco: Fotos;
  numero: number;
  aplicar: Aplicar;
  imagens: ImagensDoEditor;
  erro?: string;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const prefixo = useId();
  const [preparando, setPreparando] = useState(false);
  const [problemas, setProblemas] = useState<string[]>([]);

  async function escolher(arquivos: FileList | null) {
    const lista = arquivos ? Array.from(arquivos) : [];
    if (entrada.current) entrada.current.value = "";
    if (lista.length === 0) return;
    setProblemas([]);
    setPreparando(true);
    imagens.aoPreparar(true);
    const novas: FotoEditor[] = [];
    const avisos: string[] = [];
    try {
      for (const arquivo of lista) {
        if (novas.length >= imagens.vagas) {
          avisos.push(`Só cabem ${MAX_FOTOS_POR_ESTUDO} fotos por estudo, contando a capa. As fotos que passaram do limite não foram adicionadas.`);
          break;
        }
        const conferido = conferirArquivoOriginal(arquivo.type, arquivo.size);
        if (!conferido.ok) {
          avisos.push(`${arquivo.name}: ${conferido.mensagem}`);
          continue;
        }
        try {
          const { leitura, largura, altura } = await reduzirFoto(arquivo);
          const imagemId = crypto.randomUUID();
          imagens.registrar(imagemId, { papel: "foto", leitura, largura, altura });
          novas.push({ imagemId, descricao: "", legenda: "", previaUrl: URL.createObjectURL(leitura) });
        } catch (e) {
          avisos.push(`${arquivo.name}: ${e instanceof Error ? e.message : "Não foi possível preparar a imagem."}`);
        }
      }
      if (novas.length > 0) aplicar((e) => adicionarFotos(e, bloco.id, novas));
      setProblemas(avisos);
    } finally {
      setPreparando(false);
      imagens.aoPreparar(false);
    }
  }

  function remover(foto: FotoEditor) {
    if (foto.previaUrl?.startsWith("blob:")) URL.revokeObjectURL(foto.previaUrl);
    imagens.esquecer(foto.imagemId);
    aplicar((e) => removerFoto(e, bloco.id, foto.imagemId));
  }

  const cheio = imagens.vagas <= 0;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-base text-slate-800">
        Toda foto precisa de uma descrição curta: é o que o leitor de tela lê para quem não enxerga a imagem. Aceitamos JPEG, PNG e WebP, de até 10 MB cada; o app reduz a foto antes de guardá-la. Cada estudo pode ter até {MAX_FOTOS_POR_ESTUDO} fotos, contando a capa
        {" "}({imagens.vagas > 0 ? `ainda cabem ${imagens.vagas}` : "o limite foi atingido"}).
      </p>

      <input
        ref={entrada}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-label={`Arquivos das fotos do bloco ${numero}`}
        onChange={(e) => void escolher(e.currentTarget.files)}
      />

      {preparando && (
        <p role="status" className="text-base text-slate-800">
          Preparando as fotos…
        </p>
      )}
      {problemas.length > 0 && (
        <ul role="alert" className="flex list-disc flex-col gap-1 pl-5 text-sm font-medium text-red-800">
          {problemas.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      {bloco.fotos.length > 0 && (
        <ol className="flex flex-col gap-4">
          {bloco.fotos.map((foto, i) => {
            const n = i + 1;
            const idDescricao = `${prefixo}-d-${foto.imagemId}`;
            const idLegenda = `${prefixo}-l-${foto.imagemId}`;
            const semDescricao = erro !== undefined && foto.descricao.trim() === "";
            return (
              <li key={foto.imagemId} data-testid="foto-editor" className="flex flex-col gap-3 rounded-lg border border-slate-300 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-base font-semibold text-slate-900">Foto {n}</h4>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={BOTAO_PEQUENO}
                      disabled={i === 0}
                      aria-label={`Subir foto ${n} do bloco ${numero}`}
                      onClick={() => aplicar((e) => moverFoto(e, bloco.id, i, "cima"))}
                    >
                      Subir
                    </button>
                    <button
                      type="button"
                      className={BOTAO_PEQUENO}
                      disabled={i === bloco.fotos.length - 1}
                      aria-label={`Descer foto ${n} do bloco ${numero}`}
                      onClick={() => aplicar((e) => moverFoto(e, bloco.id, i, "baixo"))}
                    >
                      Descer
                    </button>
                    <button type="button" className={BOTAO_PEQUENO} aria-label={`Remover foto ${n} do bloco ${numero}`} onClick={() => remover(foto)}>
                      Remover
                    </button>
                  </div>
                </div>
                {foto.previaUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) ou rota autenticada
                  <img
                    src={foto.previaUrl}
                    alt={foto.descricao ? `Prévia: ${foto.descricao}` : `Prévia da foto ${n}`}
                    className="max-h-48 w-auto self-start rounded border border-slate-300 object-contain"
                  />
                )}
                <div className="flex flex-col gap-1">
                  <label htmlFor={idDescricao} className="text-base font-medium text-slate-900">
                    Descrição da foto {n} (para quem usa leitor de tela)
                  </label>
                  <input
                    id={idDescricao}
                    type="text"
                    required
                    maxLength={MAX_DESCRICAO}
                    value={foto.descricao}
                    onChange={(e) => {
                      const descricao = e.currentTarget.value;
                      aplicar((s) => editarFoto(s, bloco.id, foto.imagemId, { descricao }));
                    }}
                    aria-invalid={semDescricao ? true : undefined}
                    className={CAMPO}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor={idLegenda} className="text-base font-medium text-slate-900">
                    Legenda da foto {n} (opcional)
                  </label>
                  <input
                    id={idLegenda}
                    type="text"
                    maxLength={MAX_LEGENDA}
                    value={foto.legenda}
                    onChange={(e) => {
                      const legenda = e.currentTarget.value;
                      aplicar((s) => editarFoto(s, bloco.id, foto.imagemId, { legenda }));
                    }}
                    className={CAMPO}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <button type="button" className={classesBotao("secundario")} disabled={preparando || cheio} onClick={() => entrada.current?.click()}>
        {bloco.fotos.length === 0 ? "Escolher fotos" : "Escolher mais fotos"}
      </button>

      {erro && (
        <p role="alert" className="text-sm font-medium text-red-800">
          {erro}
        </p>
      )}
    </div>
  );
}
