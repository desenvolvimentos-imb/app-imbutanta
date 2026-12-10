"use client";
// Sexo dos participantes do Louvor, SÓ LEITURA (013, História 8): quem informa é a própria pessoa (cadastro ou Minha conta). Usado apenas na
// composição vocal; visível a líderes e administradores (o banco decide; esta tela só aparece para eles).
// Em tabela (tela larga) ou linhas compactas, com busca e "Mostrar mais" (022); não há nenhuma ação.
import { Etiqueta } from "@/components/base/Etiqueta";
import { ListaDePessoas } from "@/components/padroes/ListaDePessoas";
import type { ParticipanteDeApoio } from "@/lib/louvor/dados";

const ROTULO = { masculino: "Masculino", feminino: "Feminino" } as const;

export function ListaSexoLeitura({ participantes }: { participantes: ParticipanteDeApoio[] }) {
  return (
    <ListaDePessoas<ParticipanteDeApoio>
      rotulo="Sexo dos participantes"
      pessoas={participantes}
      tituloDaEtiqueta="Sexo"
      buscaMinima={6}
      papel={(p) =>
        p.sexo ? (
          <span className="text-base">
            {ROTULO[p.sexo]} <span className="text-sm text-tinta-suave">(informado pela pessoa)</span>
          </span>
        ) : (
          <Etiqueta tom="atencao">ainda não informado pela pessoa</Etiqueta>
        )
      }
      vazio="Ninguém participa deste ministério ainda."
    />
  );
}
