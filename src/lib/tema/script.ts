// Script em linha do <head> (028): roda antes da primeira pintura e já grava `data-tema` no <html>, para a tela nascer no tema
// certo, sem piscar. O texto é UMA fonte só: o layout o injeta e o teste o executa (tests/unit/tema.test.ts). Precisa ser
// JavaScript simples e autossuficiente (não importa nada) e nunca pode lançar erro: sem `localStorage`, o tema é Claro.
import { CHAVE_DO_TEMA } from "@/lib/tema/escolha";

export const SCRIPT_DO_TEMA = `(function(){try{var e=null;try{e=localStorage.getItem(${JSON.stringify(CHAVE_DO_TEMA)})}catch(_){}var t="claro";if(e==="escuro")t="escuro";else if(e==="automatico"){try{if(matchMedia("(prefers-color-scheme: dark)").matches)t="escuro"}catch(_){}}document.documentElement.setAttribute("data-tema",t)}catch(_){}})();`;
