// Aparência dos campos de formulário (funcionalidade 021), compartilhada por `Campo`, `CampoSenha` e pelos campos próprios
// (telefone, datas…). Rótulo SEMPRE visível acima; campo de 52 px com borda de 2 px que dá 3:1 de contraste (WCAG 1.4.11);
// erro com ícone, texto e borda vermelha: três sinais, não só a cor.
export const CLASSES_ROTULO = "text-[15px] font-bold text-tinta";

export const CLASSES_CAMPO =
  "min-h-13 w-full rounded-controle border-2 border-borda-controle bg-superficie px-3.5 text-base text-tinta focus:outline-3 focus:outline-offset-2 focus:outline-marca aria-[invalid=true]:border-erro read-only:bg-fundo disabled:opacity-60";

export const CLASSES_DICA = "text-[13px] text-tinta-suave";
export const CLASSES_ERRO = "flex items-center gap-1.5 text-sm font-semibold text-erro";
