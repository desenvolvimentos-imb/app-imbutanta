# 0030 — Nova identidade visual: tokens próprios, fontes do `next/font` e ícones do app instalado

- **Data**: 2026-12-09
- **Situação**: Aceita (implementada na funcionalidade 021)
- **Origem**: `021-nova-identidade-visual` ([plano](../../specs/021-nova-identidade-visual/plan.md), [pesquisa](../../specs/021-nova-identidade-visual/research.md)) e o [guia visual](../design/guia-visual.md)

## Contexto

O visual do app era pesado (azul escuro, bordas grossas, caixas cinza) e a tela inicial não dizia por onde começar, num público que usa quase só o celular e inclui muitas pessoas mais velhas. Em conversa de design (dezembro de 2026) escolhemos a direção "acolhedora e orientada à ação", com a cara da Igreja Metodista no Butantã (logo verde-azulada e a faixa do canal da igreja). O app tem ~170 componentes e 235 arquivos com a paleta antiga: era preciso trocar a identidade **sem reescrever as telas** e **sem custo** (constituição VI).

## Decisão

1. **Tokens semânticos em pt-BR** (`fundo`, `superficie`, `borda`, `borda-controle`, `tinta`, `tinta-suave`, `marca`, `marca-clara`, `marca-logo`, `atencao-*`, `sucesso-*`, `erro*`…) no `@theme` do Tailwind 4, em `src/app/globals.css`. Nenhuma biblioteca de componentes. A troca das cores antigas é **mecânica e única**, e o teste `sem-cores-antigas` impede a volta.
2. **A cor da logo (`#7A9FA8`) é só decoração** (2,86:1 sobre branco). Tudo que se lê ou se toca usa o verde-azulado escuro `#2C5663` (8:1). O contorno de controle é `#918979`, e não o `#9A9284` do desenho original, porque este dá 2,78:1 sobre o fundo creme (mínimo 3:1). Os contrastes dos tokens são **conferidos por teste** a partir do próprio CSS.
3. **Fontes pelo `next/font/google`**: **Montserrat** (700 e 800, títulos e números) e **Figtree** (variável, corpo). São **baixadas no build e servidas pelo próprio app**: o navegador de quem usa o app **não faz nenhum pedido ao Google** (privacidade) e não há custo (VI). Subconjunto `latin` (cobre o português), `display: swap` e fonte de reserva ajustada para não saltar o layout. O build precisa de internet na primeira vez; se isso virar problema, a reserva é o `next/font/local` com os arquivos no repositório (as duas famílias têm licença livre OFL).
4. **Ícones em SVG próprio** (componente `Icone`), sem biblioteca e sem emoji.
5. **Ícones do app instalado e logo**: `theme_color` e `themeColor` passam de `#1e3a8a` para `#2C5663`; `background_color` para `#F6F3EE`. Os ícones (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`) são refeitos a partir da logo verde-azulada fornecida pela igreja, **centralizada em fundo branco com 20% de margem** (zona segura do ícone `maskable`), por um script (`scripts/identidade/gerar-icones.mjs`) que usa o `sharp` já instalado pelo Next (sem dependência nova). O nome do app e o `start_url` não mudam. A logo vai para `public/logo/`; a versão preta continua reservada à impressão dos relatórios.
6. **Navegação sem JavaScript de layout**: a barra inferior some quando há barra fixa de ação por CSS (`:has()`), e as abas de seção viram controle segmentado de **no máximo 3 opções** (o excedente vira link no fim da lista). O responsivo continua **só por CSS** (regra da 012).
7. **Sem mudança de regra, permissão, endereço ou dado**: nenhuma migração, nenhuma tabela, e o cadastro em dois passos **não grava nada** fora do formulário antes do envio final.

## Consequências

- Trocar a identidade no futuro é mexer em `globals.css` (e nos ícones); cor nova **precisa** de par de contraste no teste.
- O build depende de internet na primeira vez (fontes). A reserva está descrita.
- Navegadores sem `:has()` (anteriores a 2023) mostram as duas barras empilhadas; a de ação cobre a de baixo. Aceito.
- Novas telas devem usar os componentes de `src/components/base/` e os padrões de `padroes/`; cor fora dos tokens é barrada por teste.
- As telas de referência de `docs/design/telas/` guardam o valor antigo do contorno (`#9A9284`); vale o guia e este registro.
- O guia visual e este registro passam a ser a fonte de verdade da aparência; `docs/estrutura.md` e `docs/navegacao-e-padroes.md` apontam para eles.
