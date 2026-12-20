// REGISTRO DE COBERTURA DAS REFERÊNCIAS (feature 030, T027, FR-012). Lista cada superfície de texto do app, o renderizador que a
// desenha e o estado real: "integrado" (o arquivo usa `TextoCampo`/`TextoAviso`/`TextoEstudo`/`TextoComReferencias`) ou "pendente"
// (ainda texto simples). Pendente traz o motivo e o `bloqueio`: "link" (o texto está dentro de link/botão/rótulo e não pode receber
// link aninhado até separar a ação "Abrir" do texto), "editor" (depende de editor/Campo, T035), "estatico" (sem referência a
// reconhecer hoje) ou "inventario" (renderizador ainda não conferido). `tests/unit/biblia-cobertura-textos.test.ts` confere o
// integrado no arquivo, que todo arquivo de componente que usa o reconhecimento está aqui (ninguém integra sem registrar) e que
// o pendente "link" realmente está dentro de link. Campos estruturados (senha, email, telefone, URL, data, horário, número, código,
// arquivo/importação, busca) NÃO são prosa e ficam fora do registro por contrato (FR-012).
export type EstadoDaCobertura = "integrado" | "pendente";
export type BloqueioDaCobertura = "link" | "editor" | "estatico" | "inventario";
export type EntradaDeCobertura = {
  familia: string;
  superficie: string;
  /** Arquivo que desenha (ou desenhará) o texto. */
  arquivo: string;
  estado: EstadoDaCobertura;
  /** Obrigatório quando pendente: por que ainda não e o que falta. */
  pendencia?: string;
  /** Obrigatório quando pendente: a natureza do que falta. */
  bloqueio?: BloqueioDaCobertura;
};

export const FAMILIAS_DO_CONTRATO = ["Avisos", "Estudos", "Agenda", "Trilhas", "Quiz", "Escalas e disponibilidade", "Ministérios e Louvor", "Conta e demais prosa editável", "Texto estático e gerado"] as const;

export const COBERTURA_DE_TEXTOS: readonly EntradaDeCobertura[] = [
  // Avisos
  { familia: "Avisos", superficie: "corpo (leitura autenticada)", arquivo: "src/components/LeituraAviso.tsx", estado: "integrado" },
  { familia: "Avisos", superficie: "título (leitura autenticada)", arquivo: "src/components/LeituraAviso.tsx", estado: "integrado" },
  { familia: "Avisos", superficie: "corpo (leitura pública)", arquivo: "src/components/LeituraAvisoPublico.tsx", estado: "integrado" },
  { familia: "Avisos", superficie: "título (leitura pública)", arquivo: "src/components/LeituraAvisoPublico.tsx", estado: "integrado" },
  { familia: "Avisos", superficie: "título e prévia nos cartões da lista", arquivo: "src/components/ItemAviso.tsx", estado: "pendente", bloqueio: "link", pendencia: "o cartão inteiro é um link; separar a ação Abrir da região do texto antes de linkar" },
  { familia: "Avisos", superficie: "título e prévia nos cartões públicos", arquivo: "src/components/ItemAvisoPublico.tsx", estado: "pendente", bloqueio: "link", pendencia: "o cartão inteiro é um link; separar a ação Abrir da região do texto antes de linkar" },
  // Estudos
  { familia: "Estudos", superficie: "blocos de texto", arquivo: "src/components/LeituraEstudo.tsx", estado: "integrado" },
  { familia: "Estudos", superficie: "título e resumo (leitura e prévia)", arquivo: "src/components/LeituraEstudo.tsx", estado: "integrado" },
  { familia: "Estudos", superficie: "legendas das fotos", arquivo: "src/components/GaleriaFotos.tsx", estado: "pendente", bloqueio: "inventario", pendencia: "legenda convive com botão de ampliar; conferir se está fora do botão antes de linkar" },
  { familia: "Estudos", superficie: "título nos cartões da lista", arquivo: "src/components/ItemEstudo.tsx", estado: "pendente", bloqueio: "link", pendencia: "o cartão inteiro é um link; separar a ação Abrir do texto" },
  // Agenda
  { familia: "Agenda", superficie: "título, local e descrição (detalhe e prévia)", arquivo: "src/components/DetalheDoEvento.tsx", estado: "integrado" },
  { familia: "Agenda", superficie: "título e local nos cartões da lista", arquivo: "src/components/CartaoEvento.tsx", estado: "pendente", bloqueio: "link", pendencia: "o cartão é um único link até o detalhe; o detalhe já recebe as referências" },
  // Trilhas
  { familia: "Trilhas", superficie: "nome e descrição", arquivo: "src/components/LeituraTrilha.tsx", estado: "integrado" },
  { familia: "Trilhas", superficie: "observação do passo", arquivo: "src/components/ListaPassosTrilha.tsx", estado: "integrado" },
  { familia: "Trilhas", superficie: "título do passo", arquivo: "src/components/ListaPassosTrilha.tsx", estado: "pendente", bloqueio: "link", pendencia: "o título do passo é o link para o estudo" },
  { familia: "Trilhas", superficie: "nome e descrição nos cartões da lista", arquivo: "src/components/ItemTrilha.tsx", estado: "pendente", bloqueio: "link", pendencia: "o cartão inteiro é um link; separar a ação Abrir do texto" },
  // Quiz
  { familia: "Quiz", superficie: "explicação (resultado e prévia)", arquivo: "src/components/ResultadoQuiz.tsx", estado: "integrado" },
  { familia: "Quiz", superficie: "pergunta e alternativas ao responder", arquivo: "src/components/QuizResponder.tsx", estado: "pendente", bloqueio: "link", pendencia: "alternativas ficam em rótulo/botão de escolha; sem link dentro de rótulo. A explicação só aparece depois do envio (segredo do gabarito intacto)" },
  // Escalas e disponibilidade
  { familia: "Escalas e disponibilidade", superficie: "motivo da recusa na lista de vagas", arquivo: "src/components/ListaVagas.tsx", estado: "integrado" },
  { familia: "Escalas e disponibilidade", superficie: "observação na grade do líder (tabela)", arquivo: "src/components/TabelaDisponibilidade.tsx", estado: "integrado" },
  { familia: "Escalas e disponibilidade", superficie: "observação na grade do líder (lista no celular)", arquivo: "src/components/GradeDisponibilidade.tsx", estado: "integrado" },
  { familia: "Escalas e disponibilidade", superficie: "evento/rótulo, mensagem e observação nos cartões de escala", arquivo: "src/components/CartaoEscala.tsx", estado: "pendente", bloqueio: "link", pendencia: "cartão é link para a escala; separar a ação Abrir do texto" },
  { familia: "Escalas e disponibilidade", superficie: "observação e motivo ao responder", arquivo: "src/components/FormularioResposta.tsx", estado: "pendente", bloqueio: "editor", pendencia: "campo de edição: o botão Incluir referência é T035; leitura posterior já está coberta acima" },
  // Ministérios e Louvor
  { familia: "Ministérios e Louvor", superficie: "descrição no cartão do ministério", arquivo: "src/components/CartaoMinisterio.tsx", estado: "pendente", bloqueio: "link", pendencia: "o cartão inteiro é um link para a central do ministério" },
  { familia: "Ministérios e Louvor", superficie: "notas e descrições das regras", arquivo: "src/components/FormularioRegra.tsx", estado: "pendente", bloqueio: "editor", pendencia: "formulário de regras: T035; renderizadores de regras (TextoRegra, ConjuntoDeRegras) ainda a conferir um a um" },
  // Conta e demais prosa
  { familia: "Conta e demais prosa editável", superficie: "campos livres persistidos", arquivo: "src/components/Campo.tsx", estado: "pendente", bloqueio: "editor", pendencia: "`Campo` já aceita `tipo=\"prosa\"` (T035), mas nenhum uso optou ainda: ver `COBERTURA_DE_CAMPOS` abaixo; nomes e rótulos de aparelhos ainda sem leitura conferida" },
  // Texto estático e gerado
  { familia: "Texto estático e gerado", superficie: "ajuda, mensagens, notificações no app, legal", arquivo: "src/app/(legal)/privacidade/page.tsx", estado: "pendente", bloqueio: "estatico", pendencia: "texto estático não tem referência a reconhecer hoje; reconferir na validação e na lista de notificações (ListaDeNotificacoes)" },
];

// ─── Campos de ESCRITA (T035): onde a pessoa digita. Separado das superfícies de leitura acima. ──────────────────────────────────
// "com-botao": o campo opta por "Incluir referência" (`EditorTexto referencias` ou `Campo tipo="prosa"`). "pendente": é prosa, mas
// ainda sem botão (motivo e natureza registrados). "estruturado": não é escrita de conteúdo (FR-012) e nunca recebe o botão.
export type EntradaDeCampo = {
  familia: string;
  campo: string;
  arquivo: string;
  estado: "com-botao" | "pendente" | "estruturado";
  /** Obrigatório fora de "com-botao". */
  motivo?: string;
};

const CONTROLADO = "campo controlado por estado próprio: o botão precisa de modo controlado (o gancho atual atende campo não controlado)";

export const COBERTURA_DE_CAMPOS: readonly EntradaDeCampo[] = [
  { familia: "Avisos", campo: "corpo", arquivo: "src/components/FormularioAviso.tsx", estado: "com-botao" },
  { familia: "Avisos", campo: "título", arquivo: "src/components/FormularioAviso.tsx", estado: "pendente", motivo: "input genérico do formulário (também serve ao link, tipo url); migrar o título para `Campo tipo=\"prosa\"`" },
  { familia: "Estudos", campo: "blocos de texto", arquivo: "src/components/BlocoTextoEditor.tsx", estado: "com-botao" },
  { familia: "Estudos", campo: "título e resumo", arquivo: "src/components/FormularioEstudo.tsx", estado: "pendente", motivo: CONTROLADO },
  { familia: "Agenda", campo: "título e descrição", arquivo: "src/components/FormularioEvento.tsx", estado: "pendente", motivo: CONTROLADO },
  { familia: "Trilhas", campo: "nome e descrição", arquivo: "src/components/FormularioTrilha.tsx", estado: "pendente", motivo: CONTROLADO },
  { familia: "Quiz", campo: "enunciado, alternativas e explicação", arquivo: "src/components/PerguntaEditor.tsx", estado: "pendente", motivo: `${CONTROLADO}; o enunciado e as alternativas ficam dentro de rótulo/botão na leitura` },
  { familia: "Escalas e disponibilidade", campo: "observação e motivo ao responder", arquivo: "src/components/FormularioResposta.tsx", estado: "pendente", motivo: CONTROLADO },
  { familia: "Escalas e disponibilidade", campo: "motivo da recusa", arquivo: "src/components/BotoesResposta.tsx", estado: "pendente", motivo: "textarea simples dentro do botão de resposta; avaliar o seletor no espaço da linha" },
  { familia: "Escalas e disponibilidade", campo: "mensagem da consulta", arquivo: "src/components/FormularioConsulta.tsx", estado: "pendente", motivo: "textarea própria; trocar por editor de prosa quando a leitura do cartão estiver integrada" },
  { familia: "Escalas e disponibilidade", campo: "evento e observação da escala", arquivo: "src/components/FormularioEscala.tsx", estado: "pendente", motivo: "usa `Campo`; optar por `tipo=\"prosa\"` quando `CartaoEscala` linkar (hoje o cartão é um link inteiro)" },
  { familia: "Escalas e disponibilidade", campo: "título da consulta", arquivo: "src/components/FormularioConsulta.tsx", estado: "pendente", motivo: "usa `Campo`; mesmo motivo do cartão acima" },
  { familia: "Ministérios e Louvor", campo: "observação das regras", arquivo: "src/components/FormularioRegra.tsx", estado: "pendente", motivo: CONTROLADO },
  { familia: "Ministérios e Louvor", campo: "observação das regras (nova)", arquivo: "src/components/FormularioRegraNova.tsx", estado: "pendente", motivo: CONTROLADO },
  { familia: "Ministérios e Louvor", campo: "nota de publicação", arquivo: "src/components/PublicarRegras.tsx", estado: "pendente", motivo: CONTROLADO },
  { familia: "Ministérios e Louvor", campo: "funções", arquivo: "src/components/EditorFuncoes.tsx", estado: "pendente", motivo: "nome curto de função; classificar se é prosa ou rótulo estruturado antes de optar" },
  { familia: "Conta e demais prosa editável", campo: "nome do grupo familiar", arquivo: "src/components/EditorGruposFamiliares.tsx", estado: "pendente", motivo: "nome curto; classificar (rótulo livre) e conferir a leitura antes de optar" },
  { familia: "Conta e demais prosa editável", campo: "nome do evento de geração", arquivo: "src/components/FormularioGeracao.tsx", estado: "pendente", motivo: "usa `Campo`; conferir a leitura do evento gerado antes de optar" },
  { familia: "Conta e demais prosa editável", campo: "nome da pessoa", arquivo: "src/components/FormularioDadosPessoais.tsx", estado: "estruturado", motivo: "nome de cadastro é dado de identificação, não conteúdo" },
  { familia: "Conta e demais prosa editável", campo: "senha", arquivo: "src/components/CampoSenha.tsx", estado: "estruturado", motivo: "credencial" },
  { familia: "Conta e demais prosa editável", campo: "telefone", arquivo: "src/components/CampoTelefone.tsx", estado: "estruturado", motivo: "dado de contato com máscara e validação" },
  { familia: "Ministérios e Louvor", campo: "importar regras (JSON)", arquivo: "src/components/ImportarRegras.tsx", estado: "estruturado", motivo: "arquivo JSON de importação" },
  { familia: "Ministérios e Louvor", campo: "exportar regras (JSON)", arquivo: "src/components/ExportarRegras.tsx", estado: "estruturado", motivo: "cópia em JSON para exportar" },
];
