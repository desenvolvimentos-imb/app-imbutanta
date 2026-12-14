import type { Metadata } from "next";
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { CirculoDeIniciais, iniciaisDePessoa } from "@/components/base/CirculoDeIniciais";
import { Etiqueta } from "@/components/base/Etiqueta";
import { classesBotao } from "@/components/estilos-botao";
import { BotaoSair } from "@/components/BotaoSair";
import { ExcluirConta } from "@/components/ExcluirConta";
import { FormularioDadosPessoais } from "@/components/FormularioDadosPessoais";
import { SeletorDeTema } from "@/components/conta/SeletorDeTema";
import { Pagina } from "@/components/padroes/Pagina";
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
    <Pagina variante="estreita">
      <h1 className="text-[28px] leading-tight">Minha conta</h1>

      <div className={`${classesCartao()} flex items-center gap-3.5`}>
        <CirculoDeIniciais texto={iniciaisDePessoa(perfil.nome)} tamanho={56} />
        <div className="flex min-w-0 flex-col items-start gap-1">
          <p className="break-words text-lg font-extrabold leading-snug">{perfil.nome}</p>
          <p className="break-all text-sm text-tinta-suave">{perfil.email}</p>
          <Etiqueta tom="neutra">{NOMES_PAPEL[perfil.papel]}</Etiqueta>
        </div>
      </div>
      <p className="-mt-1 px-1 text-[13px] text-tinta-suave">O e-mail é o login da conta e não pode ser alterado aqui.</p>

      <section className={`${classesCartao()} flex flex-col gap-1.5`} aria-labelledby="titulo-preferencias-notificacoes">
        <h2 id="titulo-preferencias-notificacoes" className="text-[17px] leading-snug">
          Preferências de notificações
        </h2>
        <p className="text-[15px] leading-snug text-tinta-suave">Escolha de quais notificações você quer ser avisado, no app e no aparelho.</p>
        <Link href="/conta/notificacoes" className={`${classesBotao("secundario")} mt-2`}>
          Mudar preferências de notificações
        </Link>
      </section>

      <section className={`${classesCartao()} flex flex-col gap-3`} aria-labelledby="titulo-aparencia">
        <div className="flex flex-col gap-1.5">
          <h2 id="titulo-aparencia" className="text-[17px] leading-snug">
            Aparência
          </h2>
          <p className="text-[15px] leading-snug text-tinta-suave">A escolha vale só neste aparelho e fica guardada nele.</p>
        </div>
        <SeletorDeTema />
      </section>

      <section className={`${classesCartao()} flex flex-col gap-1.5`} aria-labelledby="titulo-ver-meus-dados">
        <h2 id="titulo-ver-meus-dados" className="text-[17px] leading-snug">
          Meus dados
        </h2>
        <p className="text-[15px] leading-snug text-tinta-suave">Veja tudo o que o app guarda sobre você e baixe uma cópia.</p>
        <Link href="/meus-dados" className={`${classesBotao("secundario")} mt-2`}>
          Ver e baixar meus dados
        </Link>
      </section>

      <section className={`${classesCartao()} flex flex-col gap-4`} aria-labelledby="titulo-meus-dados">
        <h2 id="titulo-meus-dados" className="text-[17px] leading-snug">
          Editar meus dados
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
    </Pagina>
  );
}
