"use client";
// Escolher quem prega ou quem é responsável: uma pessoa do app ou um nome escrito (visitante sem conta, ou uma equipe).
import { useState } from "react";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { LIMITES_FOLHA, type PessoaDaFolha } from "@/lib/cultos/folha";

const OUTRA = "outra";
export type PessoaEscolhida = { id: string; nome: string };

export function CampoPessoa({ idCampo, rotulo, pessoas, valor, aoMudar }: { idCampo: string; rotulo: string; pessoas: readonly PessoaDaFolha[]; valor: PessoaEscolhida; aoMudar: (v: PessoaEscolhida) => void }) {
  const [escrevendo, setEscrevendo] = useState(Boolean(valor.nome));
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={idCampo} className={CLASSES_ROTULO}>{rotulo}</label>
      <select
        id={idCampo}
        value={escrevendo ? OUTRA : valor.id}
        onChange={(e) => {
          const outra = e.target.value === OUTRA;
          setEscrevendo(outra);
          aoMudar({ id: outra ? "" : e.target.value, nome: "" });
        }}
        className={CLASSES_CAMPO}
      >
        <option value="">Ninguém ainda</option>
        <option value={OUTRA}>Outra pessoa ou equipe (escrever)</option>
        {pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
      </select>
      {escrevendo && (
        <input aria-label={`${rotulo}: nome`} value={valor.nome} maxLength={LIMITES_FOLHA.nome} onChange={(e) => aoMudar({ id: "", nome: e.target.value })} placeholder="Nome" className={CLASSES_CAMPO} />
      )}
    </div>
  );
}
