/**
 * The only source for portfolio slides. The AI picks ids from this list and
 * can't add projects of its own.
 */
export const PORTFOLIO: Record<string, { name: string; kind: string }> = {
  kadobajo: { name: "Kadobajo.id", kind: "Platform CRM" },
  gripiz: { name: "The Gripiz Kuta", kind: "Website restoran" },
  maharani: { name: "maharanidigitalhub.com", kind: "Website agensi digital" },
  dewata: { name: "dewatahomeliving.com", kind: "Website interior & properti" },
};

export const DECK_BRAND = {
  name: "pixeldew",
  site: "pixeldew.xyz",
  email: "pixeldew.ads@gmail.com",
  services: ["UI/UX design", "Frontend development", "Branding", "Motion"],
  bg: "#080012",
  text: "#f6f3fa",
  mute: "#aaa1b8",
  line: "#2c2238",
  card: "#120b1e",
  mint: "#1ddd78",
  cyan: "#0ecfdf",
  magenta: "#e02cb8",
};
