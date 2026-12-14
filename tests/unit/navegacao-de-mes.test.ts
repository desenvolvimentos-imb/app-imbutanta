// Navegação de mês única (028): nomes acessíveis "Mês anterior", "Próximo mês" e "Hoje" (este só quando o mês exibido não é o atual).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NavegacaoDeMes } from "@/components/base/NavegacaoDeMes";

const BASE = { nomeDoMes: "dezembro de 2026", anteriorHref: "/agenda?mes=2026-11", proximoHref: "/agenda?mes=2027-01" };
const render = (extra: object = {}) => renderToStaticMarkup(createElement(NavegacaoDeMes, { ...BASE, ...extra }));

describe("NavegacaoDeMes", () => {
  it("tem os botões 'Mês anterior' e 'Próximo mês' apontando para os endereços dados", () => {
    const html = render();
    expect(html).toMatch(/<a[^>]*href="\/agenda\?mes=2026-11"[^>]*aria-label="Mês anterior"|<a[^>]*aria-label="Mês anterior"[^>]*href="\/agenda\?mes=2026-11"/);
    expect(html).toMatch(/<a[^>]*href="\/agenda\?mes=2027-01"[^>]*aria-label="Próximo mês"|<a[^>]*aria-label="Próximo mês"[^>]*href="\/agenda\?mes=2027-01"/);
  });
  it("mostra o nome do mês num título que anuncia a troca", () => {
    const html = render();
    expect(html).toMatch(/<h2[^>]*aria-live="polite"[^>]*>dezembro de 2026<\/h2>/);
  });
  it("o botão 'Hoje' só existe quando há `hojeHref`", () => {
    expect(render()).not.toContain('aria-label="Hoje"');
    const com = render({ hojeHref: "/agenda" });
    expect(com).toContain('aria-label="Hoje"');
    expect(com).toContain('href="/agenda"');
  });
  it("o atalho opcional (campo de mês do Resultado) aparece fora da navegação", () => {
    const html = render({ atalho: createElement("input", { type: "month", "aria-label": "Ir para o mês" }) });
    expect(html).toContain('aria-label="Ir para o mês"');
    expect(html.indexOf("</nav>")).toBeLessThan(html.indexOf('aria-label="Ir para o mês"'));
  });
  it("a navegação leva o rótulo padrão 'Mês' ou o dado", () => {
    expect(render()).toContain('<nav aria-label="Mês"');
    expect(render({ rotulo: "Mês da agenda" })).toContain('<nav aria-label="Mês da agenda"');
  });
});
