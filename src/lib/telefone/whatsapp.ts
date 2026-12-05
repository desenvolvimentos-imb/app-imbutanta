// Link que abre a conversa no WhatsApp (app no celular, WhatsApp Web no computador). O app NUNCA envia mensagem por conta própria.
export function linkWhatsApp(e164: string | null | undefined): string | null {
  if (!e164 || !/^\+[1-9]\d{6,14}$/.test(e164)) return null;
  return `https://wa.me/${e164.slice(1)}`;
}
