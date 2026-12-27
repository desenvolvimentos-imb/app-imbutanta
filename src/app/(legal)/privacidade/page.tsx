import type { Metadata } from "next";
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import { Contato } from "@/components/Contato";
import { NavegacaoLegal } from "@/components/RodapeLegal";

export const metadata: Metadata = { title: "Política de Privacidade" };

// Texto em linguagem simples, descrevendo o que o app realmente faz hoje.
// Se o app passar a coletar algo novo, atualize esta página junto (constituição, princípio V).
export default function PaginaPrivacidade() {
  return (
    <LeituraComLateral lateral={<NavegacaoLegal atual="privacidade" />}>
    <article className="flex flex-col gap-4 [&_h2]:mt-4 [&_h2]:text-[21px] [&_h2]:leading-snug [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mb-1">
      <h1 className="text-[28px] leading-tight sm:text-[32px]">Política de Privacidade</h1>
      <p className="text-sm text-tinta-suave">Última atualização: 27 de dezembro de 2026.</p>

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
        <li>
          <strong>Seus dados da Bíblia, só com o seu aceite:</strong> os versículos que você marcar, o
          capítulo onde você parou e a versão que escolher como padrão. Nada disso é guardado antes do
          seu consentimento específico (veja a seção <em>Bíblia no app</em>).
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

      <h2>Notificações no app e no aparelho</h2>
      <p>
        O app cria <strong>notificações</strong> para você: ser escalado(a), um pedido de troca, uma consulta de disponibilidade,
        um aviso ou estudo novo e os lembretes das escalas. Guardamos o <strong>tipo</strong> da notificação, uma frase
        curta com fatos que você já vê nas telas do app (como o dia e o evento), se você a <strong>leu e quando</strong>.
        Não guardamos por quanto tempo você leu nem outros hábitos de uso, e as notificações não trazem sexo, telefone nem
        dados de outras pessoas. Só você vê as suas notificações: líderes e administradores não veem os de ninguém. Elas são{" "}
        <strong>apagados automaticamente depois de 90 dias</strong> e, se você excluir a conta, na hora.
      </p>
      <p>
        Em <em>Conta → Preferências de notificações</em> você escolhe, por categoria, se quer ser avisado(a) no app e no
        aparelho, e quando quer o lembrete das escalas.
      </p>
      <p>
        Se você quiser, pode <strong>ativar as notificações no aparelho</strong> (celular, tablet ou computador). Isso só
        acontece depois que você toca em &ldquo;Ativar notificações neste aparelho&rdquo; e autoriza no próprio aparelho:{" "}
        <strong>a autorização é sua, vale para aquele aparelho e você pode retirá-la a qualquer momento</strong>, removendo
        o aparelho em <em>Preferências de notificações</em> ou desligando a permissão nas configurações dele. Para enviar a notificação, guardamos dados técnicos de contato do aparelho, uma descrição (por exemplo, &ldquo;iPhone, Safari&rdquo;) e
        a data de ativação. Os dados técnicos não aparecem em nenhuma tela nem na cópia dos seus dados; a cópia mostra o
        nome do aparelho e a data. O texto que aparece na tela do aparelho é <strong>genérico</strong> (por exemplo,
        &ldquo;Novo aviso&rdquo;), sem títulos, nomes de pessoas ou de ministérios, porque a tela de bloqueio pode
        ser vista por outras pessoas. A notificação passa pelo serviço de entrega do fabricante do seu aparelho ou navegador
        (Apple, Google, Microsoft ou Mozilla), que a entrega ao aparelho.
      </p>

      <h2>Histórico de atividades</h2>
      <p>
        Para a <strong>segurança e a prestação de contas da igreja</strong>, o app registra o que é feito nele: criar, alterar,
        excluir, publicar, cancelar, aprovar ou recusar algo, e também a sua <strong>entrada no app</strong>. Cada registro
        guarda <strong>quem fez, quando, em qual área, qual ação, qual item e qual ministério</strong>, e, nas alterações,
        <strong> quais campos mudaram</strong> (com o valor antes e depois, exceto textos longos, que aparecem só como
        &ldquo;alterou o texto&rdquo;). Na entrada guardamos apenas se o aparelho era <strong>celular ou computador</strong>:
        não guardamos endereço de rede nem o texto completo do navegador.
      </p>
      <p>
        <strong>Nunca</strong> entram no histórico telefone, sexo, senhas, códigos nem chaves (aparece só &ldquo;alterou o
        telefone&rdquo;). Também não registramos o que o app promete manter privado: reações e presenças da agenda, estudos
        e trilhas concluídos, respostas e tentativas de quiz, nem a leitura de telas, buscas ou cada envio de notificação.
      </p>
      <p>
        Só <strong>administradores</strong> (tudo) e <strong>líderes</strong> (apenas os ministérios que lideram) consultam o
        histórico; participantes comuns não o veem. <strong>Ninguém</strong> altera ou apaga registros, nem administradores.
        Você vê o que <strong>você</strong> fez em <em>Meus dados</em>. Os registros são{" "}
        <strong>apagados automaticamente depois de 24 meses</strong>. Se você excluir a conta, os registros ficam até o fim
        desse prazo, mas o seu nome deixa de aparecer: passam a mostrar &ldquo;Conta excluída&rdquo;, sem e-mail, telefone
        ou qualquer ligação com você.
      </p>

      <h2>Estudos concluídos</h2>
      <p>
        Em cada estudo você pode tocar em &ldquo;Marcar como concluído&rdquo;. O app guarda apenas{" "}
        <strong>qual estudo você concluiu e a data</strong>, para você acompanhar o que já leu e retomar de onde parou.
        O app <strong>nunca marca sozinho</strong>: nem por rolar a página, nem por tempo, nem por responder ao quiz. O
        que alguém estuda pode indicar a sua vida de fé; por isso <strong>só você vê</strong> quais estudos concluiu:
        líderes e administradores não veem o seu progresso nem o de ninguém, e não há ranking nem nota. A liderança
        enxerga apenas <strong>totais</strong>, sem nomes (por exemplo, &ldquo;9 de 31 concluíram&rdquo;), e só quando o
        estudo tem cinco ou mais pessoas com acesso, para que não seja possível descobrir quem concluiu. Não usamos as
        conclusões para notificações, relatórios com nomes nem para nenhum outro fim. Você vê essas conclusões em{" "}
        <em>Meus dados</em>, pode desmarcar um estudo, usar <em>Limpar meu progresso</em> (com confirmação) ou excluir a
        conta, que apaga tudo. O progresso nas <strong>trilhas de estudo</strong> é calculado a partir dessas conclusões já
        existentes: o app não guarda quem escolheu seguir uma trilha.
      </p>

      <h2>Bíblia no app</h2>
      <p>
        Na leitura da Bíblia, você pode marcar versículos, retomar o capítulo onde parou e escolher uma
        versão padrão. Essas informações podem revelar a sua convicção religiosa, que é um{" "}
        <strong>dado pessoal sensível</strong>. Por isso, elas só são guardadas com o seu{" "}
        <strong>consentimento específico</strong>: antes da primeira vez em que algo seu seria guardado,
        mostramos um aviso explicando a finalidade e você só continua se aceitar de forma afirmativa.{" "}
        <strong>Sem aceite, nada é guardado</strong> — nem no servidor, nem no aparelho — e você continua
        podendo ler e abrir referências normalmente, sem consentimento presumido. Se você visita sem
        entrar, a versão que escolhe na janela vale só naquele aparelho e não vai para nenhuma conta.
      </p>
      <p>
        Com o aceite, <strong>só você vê</strong> suas marcações, sua posição de leitura e sua versão
        padrão: nem a liderança nem a administração acessam esses dados de outra pessoa, e nada disso
        entra no histórico de atividades. Elas aparecem em <em>Meus dados</em>, seção Bíblia, e na cópia
        dos seus dados. Você pode <strong>retirar o consentimento a qualquer momento</strong> em{" "}
        <em>Meus dados</em>: a retirada interrompe qualquer nova guarda e sincronização dali em diante, e
        você pode apagar o que já foi guardado. Excluir a sua conta também apaga esses dados.
      </p>

      <h2>Agenda da igreja</h2>
      <p>
        Na agenda você pode dar <strong>uma reação</strong> (curtir, amei, orar, celebrar ou sorriso) a um evento e, nos
        eventos que pedem, responder <strong>&ldquo;Vou&rdquo; ou &ldquo;Não vou&rdquo;</strong>. O app guarda qual
        reação ou resposta, de quem, de qual evento e data, e quando, para a igreja saber o que acontece e se organizar.
        Quem pode ver o evento vê os totais e <strong>os nomes</strong> de quem reagiu; os nomes de quem confirmou
        presença aparecem só para quem gerencia o evento. Você pode trocar ou retirar a reação e a resposta quando
        quiser, as vê em <em>Meus dados</em> (com o título e a data do evento), e elas saem na hora se o evento for
        excluído ou se você excluir a conta. Não há comentários nem mensagens livres. Se você criar eventos, o app guarda
        quem os criou. Por favor, <strong>não escreva dados pessoais de terceiros, principalmente de crianças</strong>, na
        descrição de um evento. Se você pedir, avisaremos na véspera dos eventos em que confirmou presença, conforme as
        suas preferências de notificações (categoria Agenda).
      </p>

      <h2>Instalar o app no celular</h2>
      <p>
        O guia &ldquo;Instalar o app&rdquo; mostra o passo a passo do seu aparelho. Para isso, o <strong>seu próprio
        aparelho</strong> identifica o sistema e o navegador; o que você escolhe (dispensar o convite, &ldquo;Não quero
        instalar&rdquo;) e o fato de o app estar instalado ficam <strong>só no aparelho</strong>, e o app não guarda isso
        em nenhuma conta. Para a administração saber onde as pessoas travam, o app soma <strong>contadores anônimos</strong>{" "}
        (a data, o sistema, o navegador e se alguém viu o guia ou instalou): não há nome, conta, aparelho, endereço de
        rede nem lista de quem instalou, e por isso nada disso aparece em <em>Meus dados</em>.
      </p>

      <h2>Aparência do app</h2>
      <p>
        Em <em>Minha conta</em> você escolhe entre o visual claro, o escuro e o automático (que segue o seu aparelho). Essa
        escolha fica <strong>só no aparelho</strong>, e o app não a guarda em nenhuma conta; por isso ela não aparece em{" "}
        <em>Meus dados</em>.
      </p>

      <h2>Avisos e estudos que você já abriu</h2>
      <p>
        O selo &ldquo;Novo&rdquo; some depois que você abre o aviso ou o estudo. Para isso, a lista do que foi aberto nos últimos dias fica{" "}
        <strong>só no aparelho</strong>: ela não é enviada ao app nem mostrada à liderança.
      </p>

      <h2>Relatórios para a liderança</h2>
      <p>
        Administradores e líderes de ministério veem <strong>relatórios com números do ministério</strong> (escalas
        preenchidas, respostas, trocas, disponibilidade, pessoas e estudos). São consultas sobre dados que já existem:
        o app <strong>não guarda nada novo sobre você</strong> por causa deles e <strong>não registra quem consultou
        qual relatório</strong>. A única informação por pessoa que aparece é o <em>equilíbrio das escalas</em>: uma lista
        em ordem alfabética com quantas vezes cada pessoa foi escalada no período, usada só para conferir se a
        distribuição das escalas é justa. Ela é vista apenas por quem já tem acesso a essas escalas, não traz recusas nem
        faltas, não classifica ninguém e não sai do app: não vai para a planilha nem para a versão impressa. Para saber
        quantas pessoas saíram de um ministério o app guarda só uma <strong>contagem anônima</strong> (o ministério e a
        data, sem o seu nome).
      </p>

      <h2>Classificações dos líderes</h2>
      <p>
        Os líderes dos ministérios, como o Louvor, registram <strong>classificações operacionais</strong> usadas para
        montar as escalas: funções, restrições do mês, exceções, grupos familiares e dependências. Elas não aparecem
        em <em>Meus dados</em>, porque são registros de organização feitos pelos líderes, mas você pode{" "}
        <strong>pedir informações sobre elas</strong> ao líder do ministério ou à igreja (<Contato />).
      </p>

      <h2>Página pública de avisos</h2>
      <p>
        Alguns avisos gerais são marcados pela administração como <strong>públicos</strong>. Eles
        ficam visíveis <strong>na internet, a qualquer pessoa, sem login</strong>, na página{" "}
        <strong>Avisos</strong>, e podem ser compartilhados por link. Quem visita essa página{" "}
        <strong>não precisa criar conta</strong> e <strong>não coletamos dados de quem a visita</strong>:
        não pedimos cadastro, não usamos cookies de acompanhamento nem ferramentas de rastreamento, e
        não guardamos um registro de quem acessou. Por isso, pedimos à administração que{" "}
        <strong>não inclua dados pessoais</strong> (telefones, endereços, nomes de crianças) em
        avisos públicos.
      </p>

      <h2>Para que usamos</h2>
      <ul>
        <li>Identificar você e permitir o seu acesso ao app da igreja.</li>
        <li>Controlar quem tem acesso e mostrar o conteúdo adequado ao papel de cada pessoa.</li>
        <li>Organizar quem participa de cada ministério e decidir os pedidos de entrada.</li>
        <li>Enviar emails de confirmação do cadastro e de recuperação de senha.</li>
        <li>Avisar você, no app e, se você ativar, no aparelho, do que acontece e do que precisa fazer.</li>
        <li>Compor as vozes das escalas do Louvor (sexo) e permitir que líderes e administradores falem com você sobre escalas (telefone).</li>
        <li>Guardar, só com o seu aceite, suas marcações, sua posição de leitura e sua versão padrão da Bíblia, para você retomar a leitura em qualquer aparelho.</li>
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
          Quando você está em uma escala publicada de um culto, o seu <strong>nome e a sua função</strong> aparecem na
          página desse culto para quem também serve nele, para os líderes das equipes, para o ministério que organiza os
          cultos e para os administradores. Quem recusa a escala deixa de aparecer. Recusas, motivos e pedidos de troca
          não são mostrados ali.
        </li>
        <li>
          Quando você <strong>prega ou é responsável por um momento</strong> de um culto, o seu nome aparece na folha desse
          culto para essas mesmas pessoas, e a folha pode ser impressa por elas.
        </li>
        <li>
          As <strong>observações para a equipe</strong> de um culto são texto livre lido por essas mesmas pessoas. Não
          registre nelas dados pessoais sensíveis, principalmente de crianças.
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
        confirmação). Se você ativar as notificações no aparelho, o serviço de entrega do fabricante do aparelho ou do navegador
        também recebe a notificação. Alguns desses serviços podem processar dados fora do Brasil.
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Guardamos os seus dados enquanto a sua conta existir. Quando você exclui a conta, o seu nome,
        o email, o sexo, o telefone e as credenciais são apagados. Registros técnicos mantidos pelos prestadores (como
        registros de acesso) seguem as regras deles. As notificações são guardadas por até 90 dias; os aparelhos ativados, até
        você removê-los ou excluir a conta.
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
        <li>
          <strong>retirar o consentimento da Bíblia e apagar esses dados</strong> em{" "}
          <em>Conta → Meus dados</em>, seção Bíblia;
        </li>
        <li>pedir informações sobre com quem os dados são compartilhados.</li>
      </ul>
      <p>
        Para qualquer pedido ou dúvida sobre os seus dados, <Contato />.
      </p>

      <h2>Mudanças nesta política</h2>
      <p>
        Se mudarmos algo importante, atualizaremos esta página e a data no topo. Veja também os{" "}
        <a href="/termos" className="font-semibold text-marca underline">
          Termos de Uso
        </a>
        .
      </p>
    </article>
    </LeituraComLateral>
  );
}
