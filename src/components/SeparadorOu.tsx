// "ou use o seu email": a linha com texto no meio que separa o botão do Google do formulário de email (telas Entrar e Criar conta).
export function SeparadorOu() {
  return (
    <p className="flex items-center gap-3 text-sm text-tinta-suave">
      <span aria-hidden="true" className="h-px flex-1 bg-borda" />
      ou use o seu email
      <span aria-hidden="true" className="h-px flex-1 bg-borda" />
    </p>
  );
}
