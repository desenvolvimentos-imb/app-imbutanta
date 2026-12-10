// T016/T007: tabela de redirecionamento por situação da conta e permissões por papel.
// Desde a funcionalidade 002 não existe papel global "líder": quem lidera um ministério ativo
// chega aqui como `lidera = true` (derivado das participações, lido do banco a cada requisição).
// A interface usa isto só por conveniência; quem garante a segurança é o banco (RLS).
import { describe, expect, it } from "vitest";
import { destinoPara, rotaDaSituacao } from "@/lib/auth/permissoes";
import { acoesDaArea } from "@/lib/navegacao/menu";

describe("rotaDaSituacao", () => {
  it("mapeia cada situação à sua tela", () => {
    expect(rotaDaSituacao("pendente")).toBe("/aguardando-aprovacao");
    expect(rotaDaSituacao("recusado")).toBe("/cadastro-recusado");
    expect(rotaDaSituacao("acesso_removido")).toBe("/acesso-removido");
    expect(rotaDaSituacao("aprovado")).toBe("/inicio");
  });
});

describe("destinoPara (null = pode ficar onde está)", () => {
  it("pendente, recusado e acesso removido só ficam na própria tela de situação", () => {
    expect(destinoPara("pendente", "membro", "/inicio", false)).toBe("/aguardando-aprovacao");
    expect(destinoPara("pendente", "membro", "/aprovacoes", false)).toBe("/aguardando-aprovacao");
    expect(destinoPara("pendente", "membro", "/aguardando-aprovacao", false)).toBeNull();
    expect(destinoPara("recusado", "membro", "/inicio", false)).toBe("/cadastro-recusado");
    expect(destinoPara("recusado", "membro", "/aguardando-aprovacao", false)).toBe("/cadastro-recusado");
    expect(destinoPara("acesso_removido", "membro", "/usuarios", false)).toBe("/acesso-removido");
  });
  it("aprovado não fica nas telas de situação", () => {
    expect(destinoPara("aprovado", "membro", "/aguardando-aprovacao", false)).toBe("/inicio");
    expect(destinoPara("aprovado", "membro", "/cadastro-recusado", false)).toBe("/inicio");
  });
  it("membro sem liderança acessa início, conta e ministérios, mas não aprovações nem usuários", () => {
    expect(destinoPara("aprovado", "membro", "/inicio", false)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/conta", false)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/meus-ministerios", false)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/ministerios", false)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/ministerios/abc", false)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/aprovacoes", false)).toBe("/inicio");
    expect(destinoPara("aprovado", "membro", "/usuarios", false)).toBe("/inicio");
    expect(destinoPara("aprovado", "membro", "/ministerios/novo", false)).toBe("/inicio");
  });
  it("quem lidera algum ministério acessa aprovações, mas não usuários nem a criação de ministério", () => {
    expect(destinoPara("aprovado", "membro", "/aprovacoes", true)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/usuarios", true)).toBe("/inicio");
    expect(destinoPara("aprovado", "membro", "/ministerios/novo", true)).toBe("/inicio");
  });
  it("administrador acessa tudo, com ou sem liderança", () => {
    expect(destinoPara("aprovado", "administrador", "/aprovacoes", false)).toBeNull();
    expect(destinoPara("aprovado", "administrador", "/usuarios", false)).toBeNull();
    expect(destinoPara("aprovado", "administrador", "/usuarios/outra", false)).toBeNull();
    expect(destinoPara("aprovado", "administrador", "/ministerios/novo", false)).toBeNull();
  });
  it("não confunde prefixos parecidos", () => {
    expect(destinoPara("aprovado", "membro", "/usuarios-falso", false)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/ministerios/novo-falso", false)).toBeNull();
  });
});

describe("rotas de escalas (003): sem regra de rota nova; a barreira por ministério é do banco", () => {
  const rotas = [
    "/minhas-escalas",
    "/pedidos-de-troca",
    "/ministerios/0b9f3b56-6a2e-4c33-9d3a-1c2f4b5a6d7e/escalas",
    "/ministerios/0b9f3b56-6a2e-4c33-9d3a-1c2f4b5a6d7e/escalas/nova",
    "/ministerios/0b9f3b56-6a2e-4c33-9d3a-1c2f4b5a6d7e/funcoes",
  ];
  it("qualquer pessoa aprovada chega às telas (o banco decide o que ela vê)", () => {
    for (const r of rotas) {
      expect(destinoPara("aprovado", "membro", r, false), r).toBeNull();
      expect(destinoPara("aprovado", "membro", r, true), r).toBeNull();
      expect(destinoPara("aprovado", "administrador", r, false), r).toBeNull();
    }
  });
  it("quem não está aprovado continua preso à tela da sua situação", () => {
    expect(destinoPara("pendente", "membro", "/minhas-escalas", false)).toBe("/aguardando-aprovacao");
    expect(destinoPara("recusado", "membro", "/pedidos-de-troca", false)).toBe("/cadastro-recusado");
  });
});

describe("rotas de disponibilidade (004): sem regra de rota nova; a barreira por ministério é do banco", () => {
  const rotas = [
    "/disponibilidade",
    "/disponibilidade/0b9f3b56-6a2e-4c33-9d3a-1c2f4b5a6d7e",
    "/ministerios/0b9f3b56-6a2e-4c33-9d3a-1c2f4b5a6d7e/disponibilidade",
    "/ministerios/0b9f3b56-6a2e-4c33-9d3a-1c2f4b5a6d7e/disponibilidade/nova",
    "/ministerios/0b9f3b56-6a2e-4c33-9d3a-1c2f4b5a6d7e/disponibilidade/1f8a3b56-6a2e-4c33-9d3a-1c2f4b5a6d7e",
  ];
  it("qualquer pessoa aprovada chega às telas (o banco decide o que ela vê)", () => {
    for (const rota of rotas) {
      expect(destinoPara("aprovado", "membro", rota, false), rota).toBeNull();
      expect(destinoPara("aprovado", "administrador", rota, false), rota).toBeNull();
    }
  });
  it("quem não está aprovado continua preso à tela da sua situação", () => {
    expect(destinoPara("pendente", "membro", "/disponibilidade", false)).toBe("/aguardando-aprovacao");
    expect(destinoPara("acesso_removido", "membro", rotas[2], false)).toBe("/acesso-removido");
  });
});

describe("rotas do Louvor (005): sem regra de rota nova; a barreira é do banco", () => {
  const id = "0b9f3b56-6a2e-4c33-9d3a-1c2f4b5a6d7e";
  const rotas = ["", "/cadastros", "/gerar", "/limitacoes", "/relatorio", "/conferencia", "/regras"].map(
    (p) => `/ministerios/${id}/louvor${p}`,
  );
  it("qualquer pessoa aprovada chega às telas (o banco decide o que ela vê; quem não pode recebe 404)", () => {
    for (const rota of rotas) {
      expect(destinoPara("aprovado", "membro", rota, false), rota).toBeNull();
      expect(destinoPara("aprovado", "administrador", rota, false), rota).toBeNull();
    }
  });
  it("quem não está aprovado continua preso à tela da sua situação", () => {
    expect(destinoPara("pendente", "membro", rotas[0], false)).toBe("/aguardando-aprovacao");
    expect(destinoPara("recusado", "membro", rotas[2], false)).toBe("/cadastro-recusado");
  });
});

describe("rotas de informativos (007): só a gestão tem regra de rota; a barreira de verdade é do banco", () => {
  const GESTAO = ["/informativos/gerenciar", "/informativos/gerenciar/novo", "/informativos/gerenciar/abc/visualizar"];
  const LEITURA = ["/informativos", "/informativos/arquivados", "/informativos/abc", "/informativos/abc/imagem"];

  it("membro comum é levado ao início ao pedir a gestão", () => {
    for (const rota of GESTAO) expect(destinoPara("aprovado", "membro", rota, false), rota).toBe("/inicio");
  });
  it("líder e administrador passam pela gestão", () => {
    for (const rota of GESTAO) {
      expect(destinoPara("aprovado", "membro", rota, true), rota).toBeNull();
      expect(destinoPara("aprovado", "administrador", rota, false), rota).toBeNull();
    }
  });
  it("ler vale para toda pessoa aprovada, com ou sem liderança", () => {
    for (const rota of LEITURA) {
      expect(destinoPara("aprovado", "membro", rota, false), rota).toBeNull();
      expect(destinoPara("aprovado", "membro", rota, true), rota).toBeNull();
      expect(destinoPara("aprovado", "administrador", rota, false), rota).toBeNull();
    }
  });
  it("conta que não está aprovada continua indo para a própria tela, nunca aos informativos", () => {
    expect(destinoPara("pendente", "membro", "/informativos", false)).toBe("/aguardando-aprovacao");
    expect(destinoPara("acesso_removido", "membro", "/informativos/abc", false)).toBe("/acesso-removido");
    expect(destinoPara("recusado", "membro", "/informativos/gerenciar", false)).toBe("/cadastro-recusado");
  });
  it("um endereço parecido com a gestão não é tratado como ela", () => {
    expect(destinoPara("aprovado", "membro", "/informativos/gerenciarx", false)).toBeNull();
  });
  it("o atalho da gestão aparece só para administrador e para quem lidera", () => {
    expect(acoesDaArea("igreja", { papel: "administrador", lidera: false }).map((a) => a.href)).toContain("/informativos/gerenciar");
    expect(acoesDaArea("igreja", { papel: "membro", lidera: true }).map((a) => a.href)).toContain("/informativos/gerenciar");
    expect(acoesDaArea("igreja", { papel: "membro", lidera: false }).map((a) => a.href)).not.toContain("/informativos/gerenciar");
  });
});

describe("atalho Gerenciar estudos (010)", () => {
  it("aparece só para administrador e para quem lidera", () => {
    expect(acoesDaArea("estudos", { papel: "administrador", lidera: false }).map((a) => a.href)).toContain("/estudos/gerenciar");
    expect(acoesDaArea("estudos", { papel: "membro", lidera: true }).map((a) => a.href)).toContain("/estudos/gerenciar");
    expect(acoesDaArea("estudos", { papel: "membro", lidera: false }).map((a) => a.href)).not.toContain("/estudos/gerenciar");
  });
});

describe("rotas de estudos (010): só a gestão tem regra de rota; a barreira de verdade é do banco", () => {
  const GESTAO = ["/estudos/gerenciar", "/estudos/gerenciar/novo", "/estudos/gerenciar/abc", "/estudos/gerenciar/abc/visualizar"];
  const LEITURA = ["/estudos", "/estudos/arquivados", "/estudos/abc", "/estudos/abc/imagem/def"];

  it("membro comum é levado ao início ao pedir a gestão", () => {
    for (const rota of GESTAO) expect(destinoPara("aprovado", "membro", rota, false), rota).toBe("/inicio");
  });
  it("líder e administrador passam pela gestão", () => {
    for (const rota of GESTAO) {
      expect(destinoPara("aprovado", "membro", rota, true), rota).toBeNull();
      expect(destinoPara("aprovado", "administrador", rota, false), rota).toBeNull();
    }
  });
  it("ler vale para toda pessoa aprovada, com ou sem liderança", () => {
    for (const rota of LEITURA) {
      expect(destinoPara("aprovado", "membro", rota, false), rota).toBeNull();
      expect(destinoPara("aprovado", "membro", rota, true), rota).toBeNull();
      expect(destinoPara("aprovado", "administrador", rota, false), rota).toBeNull();
    }
  });
  it("conta que não está aprovada continua indo para a própria tela, nunca aos estudos", () => {
    expect(destinoPara("pendente", "membro", "/estudos", false)).toBe("/aguardando-aprovacao");
    expect(destinoPara("acesso_removido", "membro", "/estudos/abc", false)).toBe("/acesso-removido");
    expect(destinoPara("recusado", "membro", "/estudos/gerenciar", false)).toBe("/cadastro-recusado");
  });
  it("um endereço parecido com a gestão não é tratado como ela", () => {
    expect(destinoPara("aprovado", "membro", "/estudos/gerenciarx", false)).toBeNull();
  });
});

// Funcionalidade 013: o cadastro completo (sexo e telefone) decide para onde vai a conta pendente e quando a tela "Complete seu cadastro" vale.
describe("destinoPara com o cadastro incompleto (013)", () => {
  const INCOMPLETO = false;
  it("pendente incompleto só fica em /completar-cadastro (bloqueante)", () => {
    expect(destinoPara("pendente", "membro", "/inicio", false, INCOMPLETO)).toBe("/completar-cadastro");
    expect(destinoPara("pendente", "membro", "/aguardando-aprovacao", false, INCOMPLETO)).toBe("/completar-cadastro");
    expect(destinoPara("pendente", "membro", "/completar-cadastro", false, INCOMPLETO)).toBeNull();
  });
  it("pendente com cadastro completo vai para a espera, e /completar-cadastro volta para ela", () => {
    expect(destinoPara("pendente", "membro", "/aguardando-aprovacao", false, true)).toBeNull();
    expect(destinoPara("pendente", "membro", "/completar-cadastro", false, true)).toBe("/aguardando-aprovacao");
    expect(destinoPara("pendente", "membro", "/inicio", false, true)).toBe("/aguardando-aprovacao");
  });
  it("aprovado incompleto pode abrir /completar-cadastro e o resto do app (a tela é adiável)", () => {
    expect(destinoPara("aprovado", "membro", "/completar-cadastro", false, INCOMPLETO)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/inicio", false, INCOMPLETO)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/estudos", false, INCOMPLETO)).toBeNull();
  });
  it("aprovado com cadastro completo não tem o que completar: vai para o início", () => {
    expect(destinoPara("aprovado", "membro", "/completar-cadastro", false, true)).toBe("/inicio");
  });
  it("recusado e acesso removido continuam nas telas deles, completos ou não", () => {
    expect(destinoPara("recusado", "membro", "/completar-cadastro", false, INCOMPLETO)).toBe("/cadastro-recusado");
    expect(destinoPara("acesso_removido", "membro", "/completar-cadastro", false, true)).toBe("/acesso-removido");
  });
  it("sem o quinto parâmetro, o comportamento anterior continua (cadastro tratado como completo)", () => {
    expect(destinoPara("pendente", "membro", "/inicio", false)).toBe("/aguardando-aprovacao");
  });
});

describe("destinoPara: Meus dados (feature 014)", () => {
  it("qualquer situação de conta pode abrir /meus-dados e as filhas", () => {
    for (const situacao of ["aprovado", "pendente", "recusado", "acesso_removido"] as const) {
      expect(destinoPara(situacao, "membro", "/meus-dados", false)).toBeNull();
      expect(destinoPara(situacao, "membro", "/meus-dados/confirmar", false)).toBeNull();
    }
  });
  it("pendente com cadastro incompleto também pode (o direito de acesso não depende do cadastro)", () => {
    expect(destinoPara("pendente", "membro", "/meus-dados", false, false)).toBeNull();
  });
  it("um endereço parecido não ganha a exceção", () => {
    expect(destinoPara("recusado", "membro", "/meus-dados-de-outro", false)).toBe("/cadastro-recusado");
  });
});

describe("rotas da agenda (024): só a gestão tem regra de rota; a barreira de verdade é do banco", () => {
  const GESTAO = ["/agenda/gerenciar", "/agenda/gerenciar/novo", "/agenda/gerenciar/abc"];
  const LEITURA = ["/agenda", "/agenda/abc", "/agenda/abc/evento.ics"];
  it("membro que não lidera é mandado para o início nas telas de gestão", () => {
    for (const rota of GESTAO) expect(destinoPara("aprovado", "membro", rota, false), rota).not.toBeNull();
  });
  it("administrador e líder entram na gestão", () => {
    for (const rota of GESTAO) {
      expect(destinoPara("aprovado", "administrador", rota, false), rota).toBeNull();
      expect(destinoPara("aprovado", "membro", rota, true), rota).toBeNull();
    }
  });
  it("toda conta aprovada lê a agenda", () => {
    for (const rota of LEITURA) expect(destinoPara("aprovado", "membro", rota, false), rota).toBeNull();
  });
  it("conta não aprovada vai para a própria tela", () => {
    expect(destinoPara("pendente", "membro", "/agenda", false)).toBe("/aguardando-aprovacao");
  });
});
