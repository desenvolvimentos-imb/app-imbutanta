"use client";

import { useId } from "react";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { contarCaracteres, LIMITES_DA_ORDEM as limites } from "@/lib/folha-culto/limites";
import type { MomentoEmEdicao } from "@/lib/folha-culto/validacao";

type Responsavel = Pick<MomentoEmEdicao, "responsavel_perfil_id" | "responsavel_texto">;

export function SeletorDeResponsavel({ valor, pessoas, vinculoAnterior, alterar }: {
  valor: Responsavel;
  pessoas: { id: string; nome: string }[];
  vinculoAnterior?: { id: string; nome: string };
  alterar: (responsavel: Responsavel) => void;
}) {
  const nomeId = useId();
  const nome = valor.responsavel_texto ?? "";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className={CLASSES_ROTULO}>
        Pessoa escalada
        <select
          className={CLASSES_CAMPO}
          value={valor.responsavel_perfil_id ?? ""}
          onChange={(evento) => alterar({ responsavel_perfil_id: evento.target.value || null, responsavel_texto: null })}
        >
          <option value="">Nenhuma pessoa selecionada</option>
          {vinculoAnterior && valor.responsavel_perfil_id === vinculoAnterior.id && (
            <option value={vinculoAnterior.id}>{vinculoAnterior.nome} (não está mais escalada)</option>
          )}
          {pessoas.map((pessoa) => <option key={pessoa.id} value={pessoa.id}>{pessoa.nome}</option>)}
        </select>
      </label>
      <label className={CLASSES_ROTULO}>
        Nome do responsável
        <input
          className={CLASSES_CAMPO}
          aria-describedby={nomeId}
          value={nome}
          onChange={(evento) => {
            const texto = evento.target.value;
            if (contarCaracteres(texto) <= limites.responsavel) {
              alterar({ responsavel_perfil_id: null, responsavel_texto: texto || null });
            }
          }}
        />
        <span id={nomeId} className="block text-sm font-normal text-tinta-suave">
          {contarCaracteres(nome)}/{limites.responsavel} caracteres
        </span>
      </label>
    </div>
  );
}
