import { describe, expect, it } from "vitest";
import { destinoPara, ehBiblia } from "@/lib/auth/permissoes";
import { catalogoPublicado, ESTRUTURAS_PUBLICADAS } from "@/lib/biblia/publicado";
import { detectarReferencias } from "@/lib/biblia/referencias";
import { formaDoEsqueleto } from "@/lib/navegacao/forma-esqueleto";

describe("acesso a /biblia (FR-001)", () => {
  it("qualquer situação de conta pode abrir a leitura, sem liberar outras telas", () => {
    for (const situacao of ["aprovado", "pendente", "recusado", "sem_acesso"] as const) {
      for (const papel of ["membro", "administrador"] as const) {
        expect(destinoPara(situacao as never, papel, "/biblia", false, true), `${situacao}/${papel}`).toBeNull();
        expect(destinoPara(situacao as never, papel, "/biblia?livro=joao", false, false)).toBeNull();
      }
    }
    // outra tela continua barrada para quem não é aprovado
    expect(destinoPara("pendente", "membro", "/estudos", false, true)).not.toBeNull();
    expect(destinoPara("recusado", "membro", "/avisos", false, true)).not.toBeNull();
  });

  it("reconhece só /biblia e filhas", () => {
    expect(ehBiblia("/biblia")).toBe(true);
    expect(ehBiblia("/biblia?x=1")).toBe(true);
    expect(ehBiblia("/bibliaxyz")).toBe(false);
    expect(ehBiblia("/meus-dados")).toBe(false);
  });

  it("a forma do esqueleto é leitura e não há loading.tsx", () => {
    expect(formaDoEsqueleto("/biblia")).toBe("leitura");
  });
});

describe("versões publicadas (ADR 0043)", () => {
  it("só a BLIVRE TR está publicada; NVI e NTLH (extensões sob permissão) e Almeida não", () => {
    expect(ESTRUTURAS_PUBLICADAS.map((e) => e.versao)).toEqual(["blivre-2018-tr"]);
    expect(catalogoPublicado().versoes).toEqual(["blivre-2018-tr"]);
  });
  it("com a BLIVRE publicada, uma referência que existe vira link; uma que não existe, não", () => {
    expect(detectarReferencias("Veja Jo 3.16", catalogoPublicado())).toHaveLength(1);
    expect(detectarReferencias("Veja Jo 99.1", catalogoPublicado())).toEqual([]);
  });
});
