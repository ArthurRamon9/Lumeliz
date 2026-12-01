export const linkWhatsapp = (numero: string, mensagem = "Olá! Vim pelo site da Lumeliz e quero tirar uma dúvida.") =>
  `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
