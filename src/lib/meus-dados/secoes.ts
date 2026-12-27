// Textos de cada seção de "Meus dados" (RF-002, RF-006): para que o app guarda aquilo e o que a pessoa faz para corrigir ou apagar. Os mesmos
// textos vão para a tela e para os dois arquivos. `caminhos` lista as telas citadas, para um teste conferir que elas existem (research.md, D13).
import type { IdSecao } from "./tipos";

export type DefSecao = {
  id: IdSecao;
  titulo: string;
  paraQueServe: string;
  comoCorrigirOuApagar: string;
  caminhos: string[];
};

export const SECOES: DefSecao[] = [
  {
    id: "conta",
    titulo: "Dados da conta",
    paraQueServe:
      "Identificam você no app e permitem o login. O sexo é usado para compor as vozes das escalas do Louvor e o telefone, para líderes e administradores entrarem em contato sobre escalas.",
    comoCorrigirOuApagar:
      "Edite nome, sexo e telefone em Minha conta. O e-mail é o login e não muda. Para apagar tudo, use Excluir conta.",
    caminhos: ["/conta"],
  },
  {
    id: "ministerios",
    titulo: "Ministérios e pedidos de entrada",
    paraQueServe: "Mostram de quais ministérios você participa e os pedidos que fez para entrar, para que os líderes montem as escalas.",
    comoCorrigirOuApagar: "Peça ao líder do ministério para sair dele, ou cancele um pedido em Meus ministérios. Para apagar tudo, use Excluir conta.",
    caminhos: ["/meus-ministerios"],
  },
  {
    id: "escalas",
    titulo: "Escalas",
    paraQueServe:
      "Registram as vagas em que você foi escalado, as respostas que deu e os pedidos de troca em que aparece, para organizar a escala de cada ministério.",
    comoCorrigirOuApagar:
      "Responda ou peça troca em Minhas escalas. Para apagar, peça ao líder do ministério ou use Excluir conta. Nos pedidos de troca não aparece a outra pessoa.",
    caminhos: ["/minhas-escalas"],
  },
  {
    id: "disponibilidade",
    titulo: "Disponibilidade",
    paraQueServe: "Guardam as datas em que você disse estar disponível ou não, e suas observações, para os líderes montarem as escalas.",
    comoCorrigirOuApagar:
      "Altere suas respostas em Disponibilidade enquanto a consulta estiver aberta; depois, peça ao líder do ministério. Para apagar tudo, use Excluir conta.",
    caminhos: ["/disponibilidade"],
  },
  {
    id: "quiz",
    titulo: "Resultados do quiz",
    paraQueServe: "Guardam sua pontuação em cada quiz de estudo (acertos, total e data), para você acompanhar seu resultado. O app não guarda as alternativas que você marcou.",
    comoCorrigirOuApagar: "Os resultados não podem ser editados. Para apagá-los, use Excluir conta.",
    caminhos: ["/estudos"],
  },
  {
    id: "progresso",
    titulo: "Estudos concluídos",
    paraQueServe:
      "Guardam os estudos que você marcou como concluídos e a data, para você acompanhar o que já leu e retomar de onde parou. Só você vê quais estudos concluiu; a liderança vê apenas totais, sem nomes.",
    comoCorrigirOuApagar:
      "Desmarque um estudo na página dele ou use Limpar meu progresso em Meu progresso. Para apagar tudo, use Excluir conta.",
    caminhos: ["/estudos/meu-progresso"],
  },
  {
    id: "agenda",
    titulo: "Agenda da igreja",
    paraQueServe:
      "Guardam as reações que você deu aos eventos, as presenças que confirmou (\"Vou\" ou \"Não vou\") os eventos que você criou (só o título e a data) e os cultos em que você prega ou é responsável por um momento, para a igreja saber o que acontece e organizar os eventos.",
    comoCorrigirOuApagar:
      "Troque ou retire a reação e a presença na página do evento, em Agenda. Eventos que você criou: edite ou exclua em Gerenciar. Participação na ordem de um culto: peça a quem organiza os cultos. Para apagar tudo, use Excluir conta.",
    caminhos: ["/agenda"],
  },
  {
    id: "conteudos",
    titulo: "Conteúdos que você criou",
    paraQueServe: "Indicam os avisos e estudos que você criou (só o título e a data), para saber quem cuida de cada conteúdo.",
    comoCorrigirOuApagar:
      "Edite ou arquive em Avisos ou Estudos; ou peça a um administrador. Ao excluir a conta, os conteúdos continuam na igreja, sem o seu nome.",
    caminhos: ["/avisos", "/estudos"],
  },
  {
    id: "notificacoes",
    titulo: "Notificações",
    paraQueServe: "Registram as notificações que o app criou para você (o tipo, a categoria e quando foi lido), para você acompanhar o que aconteceu. São apagados depois de 90 dias.",
    comoCorrigirOuApagar: "As notificações não podem ser editadas. Elas somem sozinhos em 90 dias; para apagar agora, use Excluir conta. Para receber menos notificações, mude em Preferências de notificações.",
    caminhos: ["/notificacoes"],
  },
  {
    id: "preferencias_notificacoes",
    titulo: "Preferências de notificações",
    paraQueServe: "Guardam de quais categorias você quer ser avisado, no app e no aparelho, e a sua escolha do lembrete de escala.",
    comoCorrigirOuApagar: "Altere em Minha conta, em Preferências de notificações. Para apagar tudo, use Excluir conta.",
    caminhos: ["/conta/notificacoes"],
  },
  {
    id: "aparelhos_notificacoes",
    titulo: "Aparelhos com notificações ativadas",
    paraQueServe: "Mostram em quais aparelhos você autorizou receber notificações (o nome e a data). Os dados técnicos de contato ficam guardados, mas não aparecem aqui.",
    comoCorrigirOuApagar: "Remova um aparelho em Preferências de notificações. Para apagar tudo, use Excluir conta.",
    caminhos: ["/conta/notificacoes"],
  },
  {
    id: "atividades",
    titulo: "Histórico das suas atividades",
    paraQueServe:
      "Registra o que você fez no app (criar, alterar, excluir, publicar, entrar), com data, área e item, para a segurança e a prestação de contas da igreja. Guarda só quais campos mudaram, nunca os valores. São apagados depois de 24 meses.",
    comoCorrigirOuApagar: "O histórico não pode ser editado nem apagado por ninguém: ele é a garantia de prestação de contas. Os registros somem sozinhos em 24 meses; ao Excluir conta, seu nome deixa de aparecer neles (passam a mostrar “Conta excluída”).",
    caminhos: ["/conta"],
  },
  {
    id: "biblia",
    titulo: "Bíblia: sua decisão sobre guardar marcações",
    paraQueServe:
      "Mostra se você aceitou, recusou ou retirou o consentimento para o app guardar suas marcações, posição de leitura e versão padrão da Bíblia, com a data e a versão do aviso. Esta decisão é só sua: líderes e administração não a veem.",
    comoCorrigirOuApagar: "Quando houver algo guardado, retire o consentimento e apague marcações, posição e versão padrão pelos botões desta seção, ou mude a decisão na tela da Bíblia. Ações que ficaram na fila de um aparelho sem internet são descartadas quando você retira o consentimento ou sai da conta, e a limpeza no servidor vale em todos os aparelhos assim que eles se conectarem. Excluir conta também apaga tudo.",
    caminhos: ["/biblia", "/meus-dados"],
  },
];
