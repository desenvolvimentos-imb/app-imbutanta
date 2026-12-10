// Marca ao lado da pessoa escalada: o líder foi avisado de que a vaga ultrapassa um limite obrigatório
// e continuou (005, RF-041). Só o gestor vê. Distinto da "exceção de acúmulo" (cadastro).
import { Etiqueta } from "@/components/base/Etiqueta";

export function SeloExcecaoDoLider() {
  return (
    <Etiqueta tom="atencao" icone="alerta" className="ml-2">
      Exceção do líder
    </Etiqueta>
  );
}
