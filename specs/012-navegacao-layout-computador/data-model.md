# Modelo de Dados: Navegação e Layout para Computador

**Nenhuma tabela, coluna, função ou política nova no banco.** Esta funcionalidade só define tipos de interface e deriva
pendências de dados que já existem.

## Tipos da definição (código, `src/lib/navegacao/`)

| Tipo | Campos | Notas |
|---|---|---|
| `Contexto` | `papel` (`membro` \| `administrador`), `lidera` (boolean) | O que já existe em `Perfil`; "decide" = administrador ou lidera; "administra" = administrador |
| `AreaId` | `inicio` \| `escalas` \| `informativos` \| `estudos` \| `ministerios` | As cinco áreas = os cinco destinos |
| `Destino` | `id: AreaId`, `rotulo`, `href`, `pendencia?: ChavePendenciaArea` | Exatamente cinco, na ordem fixa, iguais para todos |
| `Aba` | `rotulo`, `href`, `pendencia?: ChavePendencia` | Por área; só as telas que são abas as mostram |
| `AcaoDaArea` | `rotulo`, `href`, `quem: "gerencia"` | "Novo informativo/estudo", "Gerenciar"; só para administrador ou líder |
| `ItemDoMenu` | `rotulo`, `href` ou `acao: "sair"`, `quem`, `contagem?` | Conta, Pedidos e aprovações, Usuários, Termos e privacidade, Sair |
| `RotaDoMapa` | `padrao` (ex.: `/ministerios/[id]/escalas`), `rotulo`, `area`, `pai?` | Alimenta destaque da área, voltar e trilha |
| `LinhaDoPainel` | `chave`, `texto`, `href`, `quem` | Uma por tipo de pendência |

## Pendências (derivadas, sem armazenamento)

```text
Pendencias {
  escalasSemResposta      : number   // contarPendencias().sem_resposta
  trocas                  : number   // contarPendencias().trocas_recebidas + trocas_para_aprovar
  consultasAguardando     : number   // contarConsultasPendentes()
  pedidosEntrada          : number   // contarPedidosPendentes()           (só quem decide)
  contasNovas             : number   // contagem de perfis pendentes e verificados (só administrador)
}
```

- **Fonte**: as mesmas consultas da tela inicial de hoje (já protegidas por RLS: quem não pode ver recebe zero).
- **Falha**: `obterPendencias()` devolve `null`; navegação e painel funcionam sem indicadores (o painel mostra "não foi possível
  verificar agora").
- **Mapeamento para indicadores**: Escalas ← `escalasSemResposta + trocas + consultasAguardando`; aba Minhas escalas ← `escalasSemResposta`;
  aba Pedidos de troca ← `trocas`; aba Disponibilidade ← `consultasAguardando`; botão e item Pedidos e aprovações ←
  `pedidosEntrada + contasNovas` (item mostra a quantidade).
- **Regra de exibição**: indicador só quando o valor é maior que zero; texto para leitor de tela sempre junto (ex.: "2 pendências").

## Entidades existentes, sem mudança
Pessoa/Perfil, Papel, Ministério, Escala, Consulta de disponibilidade, Pedido de entrada, Informativo, Estudo, Quiz: as regras de
acesso e os dados não mudam; ver as specs 001 a 011.
