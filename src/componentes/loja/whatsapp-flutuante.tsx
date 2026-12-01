import { MessageCircle } from "lucide-react";
import { linkWhatsapp } from "./whatsapp";

export function WhatsappFlutuante({ numero }: { numero: string }) {
  return (
    <a
      href={linkWhatsapp(numero)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar no WhatsApp"
      className="whatsapp-flutuante fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-full border border-pix bg-papel text-pix shadow-painel transition-[scale] duration-(--dur-toque) ease-saida motion-safe:active:scale-[.97] lg:right-6 lg:bottom-6"
    >
      <MessageCircle aria-hidden strokeWidth={1.5} className="size-7" />
    </a>
  );
}
