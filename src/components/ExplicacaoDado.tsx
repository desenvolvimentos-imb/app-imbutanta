// Explicação curta de um dado pedido: para que serve e quem vê (RF-004). Ligada ao campo por aria-describedby.
export const TEXTO_SEXO = "Usado para compor as vozes das escalas do Louvor. Só líderes e administradores veem.";
export const TEXTO_TELEFONE = "Líderes e administradores usam para entrar em contato sobre escalas. Só eles veem.";

export function ExplicacaoDado({ id, texto }: { id: string; texto: string }) {
  return (
    <p id={id} className="text-sm text-tinta-suave">
      {texto}
    </p>
  );
}
