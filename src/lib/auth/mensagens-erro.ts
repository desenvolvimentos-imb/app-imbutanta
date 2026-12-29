// Traduz erros do Supabase Auth e das funções SQL para mensagens em português
// (RF-007, RF-034). Nunca mostra texto técnico cru e nunca revela se um email existe.

type ErroLike = { code?: string; message?: string; status?: number; details?: string } | null | undefined;

const GENERICA = "Algo deu errado. Tente de novo em instantes.";
const SEM_CONEXAO = "Sem conexão. Verifique a internet e tente de novo.";
const LIMITE = "Muitas tentativas. Aguarde alguns minutos e tente de novo.";

// Códigos do Supabase Auth (campo `code`) e das nossas funções SQL (message = código).
const POR_CODIGO: Record<string, string> = {
  // Histórico de atividades (029): o registro falhou, então a ação inteira foi desfeita.
  historico_falhou: "Não foi possível registrar esta ação no histórico, então ela não foi feita. Tente de novo.",
  invalid_credentials: "Email ou senha incorretos.",
  email_not_confirmed: "Confirme o seu email antes de entrar. Enviamos um link para você.",
  user_already_exists:
    "Não foi possível criar a conta com esses dados. Tente entrar ou recuperar a senha.",
  email_exists:
    "Não foi possível criar a conta com esses dados. Tente entrar ou recuperar a senha.",
  weak_password: "A senha é fraca. Use pelo menos 8 caracteres, com letras e números.",
  same_password: "A nova senha precisa ser diferente da atual.",
  over_request_rate_limit: LIMITE,
  over_email_send_rate_limit: "Muitos emails enviados. Aguarde alguns minutos e tente de novo.",
  otp_expired: "Este link expirou ou já foi usado. Peça um novo.",
  flow_state_expired: "Este link expirou ou já foi usado. Peça um novo.",
  flow_state_not_found: "Este link expirou ou já foi usado. Peça um novo.",
  sem_permissao: "Você não tem permissão para esta ação.",
  // Cultos (031)
  culto_invalido: "Este culto não está mais disponível. Atualize a tela e escolha outro.",
  culto_ja_tem_escala: "Este ministério já tem uma escala para esse culto.",
  equipe_com_escala: "Esta equipe tem escala publicada para este culto. Cancele a escala antes de marcar que ela não serve.",
  // Folha do culto (032 a 034)
  dados_invalidos: "Confira os dados e tente de novo.",
  folha_mudou: "Outra pessoa salvou esta folha enquanto você editava. Copie o que precisar, atualize a tela e refaça a sua mudança.",
  modelo_duplicado: "Já existe um modelo com esse nome.",
  modelo_nao_encontrado: "Este modelo não existe mais.",
  limite_modelos: "O limite é de 30 modelos. Exclua um antes de criar outro.",
  musica_duplicada: "Já existe uma música com esse título e autor (confira também as arquivadas).",
  musica_nao_encontrada: "Uma das músicas não está mais disponível. Atualize a tela.",
  folha_vazia: "Monte a ordem, a pregação ou as músicas antes de avisar.",
  equipe_ja_avisada: "A equipe já foi avisada e nada mudou desde então.",
  culto_encerrado: "Este culto já passou ou foi cancelado.",
  conflito_situacao: "A situação desta pessoa mudou. Atualize a lista.",
  transicao_invalida: "Esta alteração não é permitida.",
  ultimo_administrador:
    "Não é possível deixar o app sem administrador. Passe o papel de administrador a outra pessoa antes.",
  nao_encontrado: "Pessoa não encontrada.",
  // Ministérios (funcionalidade 002)
  nome_duplicado: "Já existe um ministério ativo com esse nome.",
  nome_invalido: "Informe um nome de 2 a 60 caracteres e uma descrição de até 200.",
  ultimo_lider: "O ministério precisa de pelo menos um líder. Defina outro líder antes.",
  ministerio_inativo: "Este ministério está desativado.",
  ja_participa: "Esta pessoa já participa deste ministério.",
  pedido_duplicado: "Você já tem um pedido pendente para este ministério.",
  conflito_pedido: "Este pedido já foi decidido. Atualize a lista.",
  pessoa_invalida: "Esta pessoa não pode ser adicionada.",
  sem_lider: "Escolha um líder para reativar o ministério.",
  // Escalas (funcionalidade 003)
  funcao_duplicada: "Já existe uma função ativa com esse nome neste ministério.",
  funcao_invalida: "Escolha uma função ativa deste ministério.",
  evento_invalido: "Informe o nome do evento (2 a 80 caracteres).",
  data_passada: "A data não pode ser anterior a hoje.",
  escala_somente_leitura: "Esta escala já passou e não pode mais ser alterada.",
  escala_cancelada: "Esta escala foi cancelada.",
  escala_sem_vagas: "Adicione ao menos uma vaga antes de publicar.",
  escala_nao_publicada: "Esta escala ainda não foi publicada.",
  limite_vagas: "Uma escala pode ter no máximo 50 vagas.",
  nao_participante: "Só participantes do ministério podem ser escalados.",
  evento_iniciado: "O horário de início deste evento já passou.",
  nao_escalado: "Você não está escalado nesta escala.",
  ja_escalada: "Esta pessoa já está escalada nesta escala.",
  troca_duplicada: "Esta vaga já tem um pedido de troca em andamento.",
  conflito_troca: "Este pedido já foi decidido ou perdeu efeito. Atualize a lista.",
  troca_invalida: "Escolha outra pessoa do ministério que ainda não esteja nesta escala.",
  motivo_invalido: "O motivo pode ter no máximo 200 caracteres.",
  // Disponibilidade (funcionalidade 004)
  consulta_invalida: "Confira os dados: título de 2 a 80 caracteres, observação de até 300.",
  consulta_sem_datas: "A consulta precisa ter pelo menos uma data.",
  consulta_fechada: "Esta consulta está fechada.",
  consulta_ja_aberta: "Esta consulta já está aberta.",
  prazo_invalido: "O prazo não pode ser anterior a hoje.",
  prazo_vencido: "O prazo desta consulta já passou. Informe um novo prazo ou remova o prazo para reabrir.",
  data_duplicada: "Essa data já está em outra consulta deste ministério.",
  data_encerrada: "Esta data já passou e não aceita mais respostas.",
  resposta_invalida: "Resposta inválida. Atualize a tela e tente de novo.",
  // Geração de escalas do Louvor (funcionalidade 005)
  geracao_sem_regras: "Este ministério não usa a geração automática de escalas.",
  geracao_sem_funcoes: "Cadastre as funções que faltam para gerar as escalas.",
  geracao_mes_invalido: "Escolha datas do mesmo mês, de hoje em diante e que estejam na consulta.",
  geracao_dados_desatualizados: "As escalas do mês mudaram enquanto você gerava. Gere de novo.",
  sexo_invalido: "Informe masculino ou feminino para um participante do ministério.",
  grupo_invalido: "O grupo precisa de um nome e de pelo menos duas pessoas.",
  pessoa_em_outro_grupo: "Essa pessoa já está em outro grupo.",
  dependencia_invalida: "Escolha duas pessoas diferentes do ministério.",
  dependencia_mutua: "A outra pessoa já depende desta. Remova essa dependência antes.",
  excecao_invalida: "A pessoa precisa ser apta nas duas funções.",
  restricao_invalida: "Confira a restrição: tipo, função, datas do mês e limites.",
  regra_desconhecida: "Esta regra não permite exceção.",
  // Regras editáveis do Louvor (funcionalidade 006)
  edicao_inexistente: "Não há versão em edição. Comece uma edição primeiro.",
  regra_inexistente: "Essa regra não existe mais na versão em edição.",
  regra_alterada: "Esta regra foi alterada por outra pessoa. Recarregue a página antes de salvar.",
  regra_invalida: "A regra tem um formato inválido. Confira os campos e tente de novo.",
  regra_essencial: "Esta regra é essencial para a geração e não pode ser desativada.",
  codigo_invalido: "Não foi possível criar a regra. Tente de novo.",
  conjunto_cheio: "O conjunto tem regras demais (máximo 60).",
  versao_editada: "As regras mudaram enquanto esta tela estava aberta. Recarregue a página e faça a mudança de novo.",
  versao_inexistente: "Essa versão não existe.",
  versao_publicada: "Versões publicadas não podem ser alteradas.",
  nota_invalida: "A nota pode ter no máximo 300 caracteres.",
  regras_desatualizadas: "As regras mudaram enquanto você gerava. Gere de novo.",
  // Avisos (funcionalidade 007). `nao_encontrado` e `transicao_invalida` já existem acima, com
  // texto de outro assunto: nas telas de avisos valem os de `lib/avisos/erros.ts`.
  titulo_invalido: "Informe um título de até 120 caracteres.",
  texto_invalido: "Informe o texto (até 10.000 caracteres), sem códigos ou links não permitidos.",
  validade_passada: "A validade não pode ser anterior a hoje.",
  validade_vencida: "A validade já passou. Informe uma nova validade ou remova a validade para publicar.",
  publico_so_geral: "Só avisos gerais podem ser marcados como públicos.",
  limite_fixados: "Já há 3 avisos fixados neste escopo. Desafixe outro antes.",
  imagem_invalida: "Não foi possível usar esta imagem. Tente outra.",
  descricao_obrigatoria: "Escreva uma descrição curta da imagem, para quem usa leitor de tela.",
  // Estudos (funcionalidade 010). `nao_encontrado`, `transicao_invalida` e `ministerio_inativo` já existem
  // acima: nas telas de estudos valem os de `lib/estudos/erros.ts`.
  resumo_invalido: "Informe um resumo de até 300 caracteres.",
  blocos_invalidos: "Confira os blocos do estudo: algum está incompleto ou inválido.",
  limite_blocos: "Um estudo pode ter no máximo 30 blocos.",
  limite_fotos: "Um estudo pode ter no máximo 20 fotos, contando a capa.",
  limite_pendentes: "Há imagens demais aguardando. Salve o estudo e tente de novo.",
  legenda_invalida: "A legenda pode ter no máximo 150 caracteres.",
  video_invalido: "Confira o vídeo: informe um link do YouTube e um título de até 100 caracteres.",
  imagem_nao_encontrada: "Uma das imagens não foi encontrada. Escolha a imagem de novo e tente salvar.",
  estudo_sem_blocos: "Adicione ao menos um bloco antes de publicar o estudo.",
  escopo_imutavel: "O escopo de um estudo não pode ser mudado depois de criado.",
};

export function traduzirErro(erro: ErroLike | Error): string {
  if (!erro) return GENERICA;
  const e = erro as { code?: string; message?: string; status?: number; name?: string; details?: string };

  if (e.status === 429) return LIMITE;
  // O banco informa em `details` o nome do ministério que ficaria sem líder: citar na mensagem.
  if (e.message === "ultimo_lider" && e.details) {
    return `O ministério ${e.details} precisa de pelo menos um líder. Defina outro líder antes.`;
  }
  // O banco informa em `details` o título da consulta que já tem a data: citar na mensagem.
  if (e.message === "data_duplicada" && e.details) {
    return `Essa data já está na consulta “${e.details}” deste ministério.`;
  }
  // O banco informa em `details` as funções que faltam para gerar: citar na mensagem.
  if (e.message === "geracao_sem_funcoes" && e.details) {
    return `Cadastre as funções que faltam para gerar: ${e.details}.`;
  }
  // O banco informa em `details` o nome do grupo em que a pessoa já está.
  if (e.message === "pessoa_em_outro_grupo" && e.details) {
    return `Essa pessoa já está no grupo “${e.details}”.`;
  }
  if (e.code && POR_CODIGO[e.code]) return POR_CODIGO[e.code];
  // Funções SQL levantam exceção com message igual ao código.
  if (e.message && POR_CODIGO[e.message]) return POR_CODIGO[e.message];

  const texto = `${e.name ?? ""} ${e.message ?? ""}`.toLowerCase();
  if (texto.includes("fetch failed") || texto.includes("failed to fetch") || texto.includes("network")) {
    return SEM_CONEXAO;
  }
  // Sem tradução: a tela mostra só a mensagem genérica, e o motivo real vai para o log do
  // servidor (Vercel), onde a pessoa que mantém o app consegue diagnosticar (ex.: SMTP recusado).
  // Emails são ocultados: o log não pode guardar dados pessoais (constitution V).
  console.error("[auth] erro sem tradução", {
    code: e.code,
    status: e.status,
    name: e.name,
    message: e.message?.replace(/[^\s"'<>]+@[^\s"'<>]+/g, "[email]"),
  });
  return GENERICA;
}
