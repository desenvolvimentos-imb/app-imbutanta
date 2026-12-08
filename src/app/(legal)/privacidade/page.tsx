import type { Metadata } from "next";
import { Contato } from "@/components/Contato";

export const metadata: Metadata = { title: "Política de Privacidade" };

// Texto em linguagem simples, descrevendo o que o app realmente faz hoje.
// Se o app passar a coletar algo novo, atualize esta página junto (constituição, princípio V).
export default function PaginaPrivacidade() {
  return (
    <article className="flex flex-col gap-4 text-base [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mb-1">
      <h1 className="text-3xl font-bold">Política de Privacidade</h1>
      <p className="text-sm text-slate-700">Última atualização: 8 de dezembro de 2026.</p>

      <p>
        Este app é da <strong>Igreja Metodista no Butantã</strong>, responsável pelos dados tratados
        aqui. Explicamos abaixo, de forma simples, quais dados guardamos, para quê e quais são os seus
        direitos, conforme a Lei Geral de Proteção de Dados (LGPD).
      </p>

      <h2>Quais dados guardamos</h2>
      <ul>
        <li>
          <strong>Seu nome e o email.</strong> O nome identifica você para os colegas e líderes; o email é o
          login da conta.
        </li>
        <li>
          <strong>Seu sexo (Masculino ou Feminino).</strong> Usado só para compor as vozes das escalas do Louvor.
          Você escolhe no cadastro e pode corrigir em <em>Conta</em>.
        </li>
        <li>
          <strong>Seu telefone (WhatsApp)</strong>, brasileiro ou de outro país. Usado só para líderes e
          administradores entrarem em contato com você sobre escalas. É obrigatório e pode ser corrigido em{" "}
          <em>Conta</em>.
        </li>
        <li>
          <strong>A confirmação de idade</strong> e a data em que você a fez: que você tem 18 anos ou mais, ou
          autorização de um responsável para usar o app.
        </li>
        <li>
          <strong>Sua senha</strong>, se você criar a conta com email e senha. Ela fica guardada de
          forma criptografada pelo serviço de autenticação, e nós nunca a vemos.
        </li>
        <li>
          <strong>Entrando com o Google:</strong> recebemos apenas o seu nome e o email da conta
          Google. Não acessamos contatos, arquivos, emails nem outras informações da sua conta.
        </li>
        <li>
          <strong>Dados da sua conta no app:</strong> a situação (aguardando aprovação, aprovado,
          recusado, acesso removido), o papel (membro ou administrador), a data do cadastro e
          quem decidiu a aprovação.
        </li>
        <li>
          <strong>Ministérios:</strong> de quais ministérios você participa, se é participante ou
          líder em cada um, e os pedidos que você fez para entrar (com a decisão e quando ela foi
          tomada).
        </li>
        <li>
          <strong>Cookies necessários</strong> para manter você conectado. Não usamos cookies de
          propaganda nem ferramentas que acompanham o seu comportamento.
        </li>
      </ul>

      <h2>Seus dados, em sua mão</h2>
      <p>
        Em <em>Conta → Meus dados</em> você vê tudo o que o app guarda sobre você, seção por seção, e pode{" "}
        <strong>baixar uma cópia</strong>: um arquivo para ler e imprimir e outro, estruturado, para levar a outro
        serviço. A cópia é gerada na hora, <strong>não fica guardada</strong> no app e só você a obtém: nem
        administradores nem líderes conseguem baixar a cópia de outra pessoa. Por segurança, o app pede que você
        confirme que é você se a sua entrada não for recente. Guardamos apenas a <strong>data e a hora</strong> em que
        você baixou a cópia, para você ver quando fez isso, e nunca o conteúdo.
      </p>

      <h2>Classificações dos líderes</h2>
      <p>
        Os líderes dos ministérios, como o Louvor, registram <strong>classificações operacionais</strong> usadas para
        montar as escalas: funções, restrições do mês, exceções, grupos familiares e dependências. Elas não aparecem
        em <em>Meus dados</em>, porque são registros de organização feitos pelos líderes, mas você pode{" "}
        <strong>pedir informações sobre elas</strong> ao líder do ministério ou à igreja (<Contato />).
      </p>

      <h2>Página pública de informativos</h2>
      <p>
        Alguns informativos gerais são marcados pela administração como <strong>públicos</strong>. Eles
        ficam visíveis <strong>na internet, a qualquer pessoa, sem login</strong>, na página{" "}
        <strong>Informativos</strong>, e podem ser compartilhados por link. Quem visita essa página{" "}
        <strong>não precisa criar conta</strong> e <strong>não coletamos dados de quem a visita</strong>:
        não pedimos cadastro, não usamos cookies de acompanhamento nem ferramentas de rastreamento, e
        não guardamos um registro de quem acessou. Por isso, pedimos à administração que{" "}
        <strong>não inclua dados pessoais</strong> (telefones, endereços, nomes de crianças) em
        informativos públicos.
      </p>

      <h2>Para que usamos</h2>
      <ul>
        <li>Identificar você e permitir o seu acesso ao app da igreja.</li>
        <li>Controlar quem tem acesso e mostrar o conteúdo adequado ao papel de cada pessoa.</li>
        <li>Organizar quem participa de cada ministério e decidir os pedidos de entrada.</li>
        <li>Enviar emails de confirmação do cadastro e de recuperação de senha.</li>
        <li>Compor as vozes das escalas do Louvor (sexo) e permitir que líderes e administradores falem com você sobre escalas (telefone).</li>
      </ul>
      <p>
        Não vendemos os seus dados, não os usamos para propaganda e não usamos o sexo nem o telefone para nenhuma
        outra finalidade além das descritas aqui.
      </p>
      <p>
        <strong>WhatsApp:</strong> o app só abre a conversa no aparelho de quem toca em &ldquo;Abrir conversa no
        WhatsApp&rdquo;. Ele <strong>não envia mensagens automáticas</strong>. Se um dia enviar, pediremos antes o
        seu consentimento específico, separado e que você poderá retirar quando quiser.
      </p>

      <h2>Quem pode ver os seus dados</h2>
      <ul>
        <li>
          Os líderes de um ministério veem o seu <strong>nome</strong> e o pedido que você fez para
          entrar nele, enquanto o pedido aguarda decisão.
        </li>
        <li>
          Quem faz parte do mesmo ministério que você vê o seu <strong>nome e o seu papel</strong>{" "}
          (participante ou líder) naquele ministério. Seu email não aparece para colegas.
        </li>
        <li>
          Administradores veem também o seu <strong>email, o seu papel e os seus ministérios</strong>,
          para gerenciar os acessos.
        </li>
        <li>
          Seu <strong>sexo e telefone</strong> aparecem só para você, para os administradores (de contas
          aprovadas) e para os líderes dos ministérios de que você participa. Quem sai do ministério deixa de
          ser visto pelos líderes dele. Colegas comuns <strong>não</strong> veem sexo nem telefone, só nome e papel.
        </li>
      </ul>

      <h2>Serviços que ajudam a manter o app</h2>
      <p>
        Para funcionar, o app usa prestadores de serviço que guardam ou processam dados em nosso nome:
        o <strong>Supabase</strong> (banco de dados e autenticação), a <strong>Vercel</strong>{" "}
        (hospedagem do app) e o <strong>Google</strong> (login com Google e envio dos emails de
        confirmação). Alguns desses serviços podem processar dados fora do Brasil.
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Guardamos os seus dados enquanto a sua conta existir. Quando você exclui a conta, o seu nome,
        o email, o sexo, o telefone e as credenciais são apagados. Registros técnicos mantidos pelos prestadores (como
        registros de acesso) seguem as regras deles.
      </p>

      <h2>Os seus direitos</h2>
      <p>Você pode, a qualquer momento:</p>
      <ul>
        <li>
          <strong>ver os dados que temos sobre você e baixar uma cópia</strong> sozinho, em <em>Conta → Meus dados</em>;
        </li>
        <li>
          <strong>corrigir</strong> o nome, o sexo e o telefone sozinho, em <em>Conta</em> (o email é o login e
          não muda ali; para trocá-lo, <Contato />);
        </li>
        <li>
          <strong>excluir a sua conta e os seus dados</strong> sozinho, no próprio app, em{" "}
          <em>Conta → Excluir minha conta</em> (também disponível nas telas de aguardando aprovação,
          cadastro recusado e acesso removido);
        </li>
        <li>pedir informações sobre com quem os dados são compartilhados.</li>
      </ul>
      <p>
        Para qualquer pedido ou dúvida sobre os seus dados, <Contato />.
      </p>

      <h2>Mudanças nesta política</h2>
      <p>
        Se mudarmos algo importante, atualizaremos esta página e a data no topo. Veja também os{" "}
        <a href="/termos" className="font-semibold text-blue-900 underline">
          Termos de Uso
        </a>
        .
      </p>
    </article>
  );
}
