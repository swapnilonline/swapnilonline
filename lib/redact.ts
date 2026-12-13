/** Takes contact details out of text before it goes to an outside AI service. Amounts such as ₹1,00,000 are left alone. */
export function redact(s: string): string {
  return s
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email removed]")
    .replace(/(?<![\w₹.,])\+?\(?\d[\d\s().-]{7,}\d(?![\w,])/g, (m) => (m.replace(/\D/g, "").length >= 9 ? "[number removed]" : m));
}
