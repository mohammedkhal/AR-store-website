/** A wa.me link, with an optional prefilled message. The number is digits only, international format. */
export function whatsAppLink(number: string, message?: string): string {
  const base = `https://wa.me/${number.replace(/\D/g, '')}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
