// Gravação das medições no JSON do contrato (item 8). Cada instrumento grava SÓ o que mediu e o
// arquivo vai crescendo: o mesmo `id` é substituído, os demais ficam. Quem CRIA o arquivo (o
// `medir-telas.ts`) traz o perfil; os outros instrumentos precisam que o arquivo já exista, para não
// inventar um perfil que eles não conhecem.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ErroPerfisDiferentes } from "./comparacao";
import { lerArquivoMedicoes, mesclarMedicoes, textoDoArquivo, type ArquivoMedicoes, type Medicao } from "./medicao";
import { diferencasDePerfil, type Perfil } from "./perfil";

export function gravarMedicoes(caminho: string, novas: readonly Medicao[], perfil?: Perfil): ArquivoMedicoes {
  let arquivo: ArquivoMedicoes;

  if (existsSync(caminho)) {
    const existente = lerArquivoMedicoes(readFileSync(caminho, "utf8"));
    if (perfil) {
      const { bloqueantes } = diferencasDePerfil(existente.perfil, perfil);
      if (bloqueantes.length > 0) throw new ErroPerfisDiferentes(bloqueantes);
    }
    arquivo = { perfil: perfil ?? existente.perfil, medicoes: mesclarMedicoes(existente.medicoes, novas) };
  } else if (perfil) {
    arquivo = { perfil, medicoes: mesclarMedicoes([], novas) };
  } else {
    throw new Error(
      `O arquivo ${caminho} ainda não existe. Rode primeiro o medir-telas.ts: é ele que cria o arquivo com o perfil de medição.`,
    );
  }

  mkdirSync(path.dirname(caminho), { recursive: true });
  writeFileSync(caminho, textoDoArquivo(arquivo));
  return arquivo;
}
