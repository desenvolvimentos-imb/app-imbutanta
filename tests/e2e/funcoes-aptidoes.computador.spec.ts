// 028 (história 5, RF-011 e RF-012) no computador: "Gerenciar funções" mostra o nome uma só vez, com o lápis ao lado; o mesmo percurso
// do celular (ver `ajuda/funcoes.ts`).
import { test } from "@playwright/test";
import { percursoDeRenomearFuncoes } from "./ajuda/funcoes";

test("renomear função pelo lápis: nome único, foco, salvar, nome repetido, cancelar, desativar e reativar", async ({ page }) => {
  await percursoDeRenomearFuncoes(page);
});
