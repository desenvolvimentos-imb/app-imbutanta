import type { Metadata } from "next";
import { BotaoSair } from "@/components/BotaoSair";
import { ExcluirConta } from "@/components/ExcluirConta";
import { FormularioDadosPessoais } from "@/components/FormularioDadosPessoais";
import { exigirAcesso } from "@/lib/auth/sessao";
import { verMeusDados } from "@/lib/perfil/consultas";
import { listarPaises } from "@/lib/telefone/paises";
import { salvarMinhaConta } from "./actions";

export const metadata: Metadata = { title: "Minha conta" };

const NOMES_PAPEL = { membro: "Membro", lider: "Líder de ministério", administrador: "Administrador" } as const;

export default async function PaginaConta() {
  const perfil = await exigirAcesso("/conta");
  const dados = await verMeusDados();
  return (
    <>
      <h1 className="text-2xl font-bold">Minha conta</h1>
      <dl className="flex flex-col gap-3 text-lg">
        <div>
          <dt className="text-sm text-slate-700">Email</dt>
          <dd>{perfil.email}</dd>
          <dd className="text-sm text-slate-700">O e-mail é o login da conta e não pode ser alterado aqui.</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-700">Papel</dt>
          <dd>{NOMES_PAPEL[perfil.papel]}</dd>
        </div>
      </dl>
      <section aria-labelledby="titulo-meus-dados" className="flex flex-col gap-3">
        <h2 id="titulo-meus-dados" className="text-xl font-semibold">
          Meus dados
        </h2>
        <FormularioDadosPessoais
          acao={salvarMinhaConta}
          paises={listarPaises()}
          comNome
          iniciais={{ nome: perfil.nome, sexo: dados.sexo ?? undefined, telefone: dados.telefone_e164 ?? undefined, pais: dados.telefone_pais ?? undefined }}
          textoBotao="Salvar"
        />
      </section>
      <BotaoSair />
      <ExcluirConta />
    </>
  );
}
