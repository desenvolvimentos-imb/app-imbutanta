import type { Metadata } from "next";
import { TelaSituacao } from "@/components/TelaSituacao";
import { FormularioDadosPessoais } from "@/components/FormularioDadosPessoais";
import { SeletorMinisterios } from "@/components/SeletorMinisterios";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarMeusPedidos, listarMinhasParticipacoes, listarMinisteriosAtivos } from "@/lib/ministerios/consultas";
import { verMeusDados } from "@/lib/perfil/consultas";
import { listarPaises } from "@/lib/telefone/paises";
import { BotaoSecundarioEnviar } from "./agora-nao";
import { agoraNao, completarCadastro } from "./actions";

export const metadata: Metadata = { title: "Complete seu cadastro" };

// Uma página só, dois modos pela situação da conta (contracts/rotas.md): pendente = bloqueante (é a porta para a fila de aprovação);
// aprovada = adiável (a pessoa continua usando o app).
export default async function PaginaCompletarCadastro({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const { voltar } = await searchParams;
  const perfil = await exigirAcesso("/completar-cadastro");
  const pendente = perfil.situacao === "pendente";

  const [dados, pedidos, participacoes, ativos] = await Promise.all([
    verMeusDados(),
    pendente ? listarMeusPedidos() : Promise.resolve([]),
    pendente ? listarMinhasParticipacoes() : Promise.resolve([]),
    pendente ? listarMinisteriosAtivos() : Promise.resolve([]),
  ]);

  // Quem já pediu ministério (no cadastro) ou já participa não escolhe de novo aqui.
  const jaTemMinisterio = pedidos.length > 0 || participacoes.length > 0;

  return (
    <TelaSituacao titulo="Complete seu cadastro">
      <p>
        Olá, {perfil.nome}! {pendente ? "Falta pouco para o seu cadastro ir para a aprovação." : "Faltam alguns dados no seu cadastro."}
      </p>
      <FormularioDadosPessoais
        acao={completarCadastro}
        paises={listarPaises()}
        comIdade={pendente && !dados?.maioridade_confirmada}
        iniciais={{ sexo: dados?.sexo ?? undefined, telefone: dados?.telefone_e164 ?? undefined, pais: dados?.telefone_pais ?? undefined }}
        textoBotao="Salvar e continuar"
        voltar={pendente ? undefined : voltar}
      >
        {pendente && !jaTemMinisterio && (
          <SeletorMinisterios
            ministerios={ativos}
            legenda="Ministérios de que você participa (opcional)"
            dica="Marcar é só um pedido: o líder de cada ministério decide se aceita."
          />
        )}
      </FormularioDadosPessoais>
      {!pendente && (
        <form action={agoraNao} className="flex flex-col gap-2">
          <input type="hidden" name="voltar" value={voltar ?? ""} />
          <BotaoSecundarioEnviar />
          <p className="text-sm text-tinta-suave">Você pode usar o app agora e completar depois. Esta tela volta no próximo acesso.</p>
        </form>
      )}
    </TelaSituacao>
  );
}
