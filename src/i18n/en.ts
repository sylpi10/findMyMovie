import type { Dictionary } from "./fr";

export const en: Dictionary = {
  meta: {
    title: "findMyMovie: what should I watch tonight?",
    description: "Three questions about your evening, five films to match.",
  },
  siteName: "Find My Movie",
  home: {
    title: "What should you watch tonight?",
    subtitle:
      "Tell us who you're with, your mood and how much time you have: we'll suggest five films to match.",
    start: "Find my movie",
  },
  quiz: {
    home: "Home",
    step: "Question {current} of {total}",
    back: "Previous question",
    restart: "Start over",
    noQuestions: "The questionnaire isn't available yet.",
  },
  results: {
    title: "Our picks",
    yourChoices: "Your choices",
    why: "Why this film",
    noOverview: "No synopsis available.",
    unknownRuntime: "Unknown runtime",
    moreIdeas: "More ideas",
    restart: "Start over",
    empty: "No film matches these choices yet. Try different answers!",
  },
  switchLanguage: "Français",
  switchLanguageLabel: "Passer en français",
  tmdbNotice:
    "This product uses the TMDB API but is not endorsed or certified by TMDB.",
  credits: "Developped by",
};
