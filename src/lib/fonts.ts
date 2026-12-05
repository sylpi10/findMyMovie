import { Bungee } from "next/font/google";

// Display font for the brand name. next/font self-hosts it at build time
// (no request to Google from the visitor's browser).
export const displayFont = Bungee({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});
