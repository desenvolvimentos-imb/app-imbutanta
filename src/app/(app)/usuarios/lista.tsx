"use client";
// Usuários em tabela (tela larga) ou linhas compactas (022), um grupo por situação. A linha mostra só nome, e-mail, papel, telefone
// (com o ícone do WhatsApp) e "Ações"; alterar papel, remover, reaprovar e restaurar acesso ficam no painel aberto por "Ações", no computador
// e no celular, como na Equipe (028). No painel o nome aparece só no título: os rótulos visíveis não o repetem, mas os nomes acessíveis
// continuam completos ("Remover acesso de Pessoa 12"). Esconder uma ação NÃO é segurança: o banco decide.
import { useActionState, useMemo } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro } from "@/components/MensagemErro";
import { Etiqueta } from "@/components/base/Etiqueta";
import { ListaDePessoas, type ColunaDePessoa } from "@/components/padroes/ListaDePessoas";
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

  // Uma lista por grupo, estável enquanto o servidor não mandar outra (a folha de ações só fecha quando a lista muda).
  const porGrupo = useMemo(() => GRUPOS.map((g) => usuarios.filter((u) => u.situacao === g.situacao)), [usuarios]);

  // `nomeAcessivel` leva o nome da pessoa (o texto visível não o repete: o título do painel já o diz).
  const botaoSituacao = (u: Usuario, nova: Situacao, rotulo: string, nomeAcessivel: string, variante: "primario" | "secundario") => (
    <form action={acaoSituacao}>
      <input type="hidden" name="id" value={u.id} />
      <input type="hidden" name="nova" value={nova} />
      <input type="hidden" name="esperada" value={u.situacao} />
      <BotaoEnviar variante={variante} aria-label={nomeAcessivel}>
        {rotulo}
      </BotaoEnviar>
    </form>
  );

  const colunasAprovados: ColunaDePessoa<Usuario>[] = [
    {
      titulo: "Telefone",
      celula: (u) => {
        const c = contatos[u.id];
        if (!c?.telefone) return "ainda não informado";
        return (
          <span className="flex flex-wrap items-center gap-1">
            <span>{c.telefone}</span>
            {c.whatsapp && <AcaoWhatsApp nome={u.nome} telefone={c.telefone} whatsapp={c.whatsapp} variante="icone" />}
          </span>
        );
      },
    },
  ];

  return (
    <>
      <MensagemErro texto={erro} />
      {GRUPOS.map((g, i) => {
        const doGrupo = porGrupo[i];
        const aprovado = g.situacao === "aprovado";
        return (
          <section key={g.situacao} aria-labelledby={`grupo-${g.situacao}`} className="flex flex-col gap-3">
            <h2 id={`grupo-${g.situacao}`} className="text-[19px] leading-snug">
              {g.titulo} ({doGrupo.length})
            </h2>
            <ListaDePessoas<Usuario>
              rotulo={g.titulo}
              pessoas={doGrupo}
              buscaMinima={aprovado ? 0 : 6}
              apoio={(u) => u.email}
              papel={aprovado ? (u) => <Etiqueta tom={u.papel === "administrador" ? "neutra" : "discreta"}>{ROTULO_PAPEL[u.papel]}</Etiqueta> : undefined}
              colunas={aprovado ? colunasAprovados : []}
              filtros={aprovado ? [{ id: "admin", rotulo: "Administradores", criterio: (u) => u.papel === "administrador" }] : []}
              vazio={g.vazio}
              erro={erro}
              erroSoNaFolha
              acoesSempreEmFolha
              acoes={(u, { prefixo }) => (
                <>
                  {u.situacao === "aprovado" && (
                    <>
                      {/* Sexo e telefone aparecem só aqui (a tabela mostra o telefone com o ícone, e o celular não tem coluna). */}
                      <p className="text-base">
                        <span className="text-sm text-tinta-suave">Sexo: </span>
                        {contatos[u.id]?.sexo ? ROTULO_SEXO[contatos[u.id].sexo!] : "ainda não informado"}
                      </p>
                      {contatos[u.id]?.telefone && contatos[u.id]?.whatsapp ? (
                        <AcaoWhatsApp nome={u.nome} telefone={contatos[u.id].telefone!} whatsapp={contatos[u.id].whatsapp!} />
                      ) : (
                        <p className="text-base">
                          <span className="text-sm text-tinta-suave">Telefone: </span>
                          {contatos[u.id]?.telefone ?? "ainda não informado"}
                        </p>
                      )}
                      <form action={acaoPapel} className="flex flex-col gap-2">
                        <input type="hidden" name="id" value={u.id} />
                        <label htmlFor={`${prefixo}papel-${u.id}`} className="text-sm font-bold">
                          Papel
                        </label>
                        <select
                          id={`${prefixo}papel-${u.id}`}
                          aria-label={`Papel de ${u.nome}`}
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
                      {botaoSituacao(u, "acesso_removido", "Remover acesso", `Remover acesso de ${u.nome}`, "secundario")}
                    </>
                  )}
                  {u.situacao === "recusado" && botaoSituacao(u, "aprovado", "Reaprovar", `Reaprovar ${u.nome}`, "primario")}
                  {u.situacao === "acesso_removido" && botaoSituacao(u, "aprovado", "Restaurar acesso", `Restaurar acesso de ${u.nome}`, "primario")}
                </>
              )}
            />
          </section>
        );
      })}
    </>
  );
}
