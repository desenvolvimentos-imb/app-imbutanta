"use client";
import { useActionState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { classesCartao } from "@/components/base/Cartao";
import { CirculoDeIniciais, iniciaisDePessoa } from "@/components/base/CirculoDeIniciais";
import { MensagemErro } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { Papel, Situacao } from "@/lib/auth/permissoes";
import { AcaoWhatsApp } from "@/components/AcaoWhatsApp";
import { alterarPapel, alterarSituacao } from "./actions";

export type Usuario = { id: string; nome: string; email: string; situacao: Situacao; papel: Papel };

const ROTULO_PAPEL: Record<Papel, string> = {
  membro: "Membro",
  administrador: "Administrador",
};

const GRUPOS: { situacao: Exclude<Situacao, "pendente">; titulo: string; vazio: string }[] = [
  { situacao: "aprovado", titulo: "Aprovados", vazio: "Ninguém aprovado." },
  { situacao: "recusado", titulo: "Cadastros recusados", vazio: "Nenhum cadastro recusado." },
  { situacao: "acesso_removido", titulo: "Acesso removido", vazio: "Ninguém com acesso removido." },
];

export type ContatoDoUsuario = { sexo: "masculino" | "feminino" | null; telefone: string | null; whatsapp: string | null };

const ROTULO_SEXO = { masculino: "Masculino", feminino: "Feminino" } as const;

export function ListaDeUsuarios({ usuarios, contatos = {} }: { usuarios: Usuario[]; contatos?: Record<string, ContatoDoUsuario> }) {
  const [estadoPapel, acaoPapel] = useActionState<EstadoForm, FormData>(alterarPapel, {});
  const [estadoSituacao, acaoSituacao] = useActionState<EstadoForm, FormData>(alterarSituacao, {});
  const erro = estadoPapel.erro ?? estadoSituacao.erro;

  const botaoSituacao = (u: Usuario, nova: Situacao, rotulo: string, variante: "primario" | "secundario") => (
    <form action={acaoSituacao}>
      <input type="hidden" name="id" value={u.id} />
      <input type="hidden" name="nova" value={nova} />
      <input type="hidden" name="esperada" value={u.situacao} />
      <BotaoEnviar variante={variante} aria-label={`${rotulo} ${u.nome}`}>
        {rotulo}
      </BotaoEnviar>
    </form>
  );

  return (
    <>
      <MensagemErro texto={erro} />
      {GRUPOS.map((g) => {
        const doGrupo = usuarios.filter((u) => u.situacao === g.situacao);
        return (
          <section key={g.situacao} aria-labelledby={`grupo-${g.situacao}`} className="flex flex-col gap-3">
            <h2 id={`grupo-${g.situacao}`} className="text-[19px] leading-snug">
              {g.titulo} ({doGrupo.length})
            </h2>
            {doGrupo.length === 0 && <p className={`${classesCartao()} text-base text-tinta-suave`}>{g.vazio}</p>}
            <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {doGrupo.map((u) => (
                <li key={u.id} className={`${classesCartao()} flex flex-col gap-3.5`}>
                  <div className="flex items-center gap-3">
                    <CirculoDeIniciais texto={iniciaisDePessoa(u.nome)} tom="logo" tamanho={44} />
                    <div className="min-w-0">
                      <p className="break-words text-base font-extrabold leading-snug">{u.nome}</p>
                      <p className="break-all text-sm text-tinta-suave">{u.email}</p>
                    </div>
                  </div>

                  {u.situacao === "aprovado" && (
                    <>
                      <p className="text-base">
                        <span className="text-sm text-tinta-suave">Sexo: </span>
                        {contatos[u.id]?.sexo ? ROTULO_SEXO[contatos[u.id].sexo!] : "ainda não informado"}
                      </p>
                      {contatos[u.id]?.telefone && contatos[u.id]?.whatsapp ? (
                        <AcaoWhatsApp nome={u.nome} telefone={contatos[u.id].telefone!} whatsapp={contatos[u.id].whatsapp!} />
                      ) : (
                        <p className="text-base">
                          <span className="text-sm text-tinta-suave">Telefone: </span>ainda não informado
                        </p>
                      )}
                      <form action={acaoPapel} className="flex flex-col gap-2">
                        <input type="hidden" name="id" value={u.id} />
                        <label htmlFor={`papel-${u.id}`} className="text-sm font-bold">
                          Papel de {u.nome}
                        </label>
                        <select
                          id={`papel-${u.id}`}
                          name="papel"
                          defaultValue={u.papel}
                          className="min-h-12 rounded-controle border-2 border-borda-controle bg-superficie px-3 text-base"
                        >
                          {(Object.keys(ROTULO_PAPEL) as Papel[]).map((p) => (
                            <option key={p} value={p}>
                              {ROTULO_PAPEL[p]}
                            </option>
                          ))}
                        </select>
                        <BotaoEnviar variante="secundario" aria-label={`Alterar papel de ${u.nome}`}>
                          Alterar papel
                        </BotaoEnviar>
                      </form>
                      {botaoSituacao(u, "acesso_removido", "Remover acesso de", "secundario")}
                    </>
                  )}
                  {u.situacao === "recusado" && botaoSituacao(u, "aprovado", "Reaprovar", "primario")}
                  {u.situacao === "acesso_removido" && botaoSituacao(u, "aprovado", "Restaurar acesso de", "primario")}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
