export const fr = {
  meta: {
    title: "FindMyMovie : quel film regarder ce soir ?",
    description: "Trois questions sur votre soirée, cinq films qui vont avec.",
  },
  siteName: "Find My Movie",
  home: {
    title: "Quel film regarder ce soir ?",
    subtitle:
      "Dites-nous avec qui vous êtes, votre humeur et le temps que vous avez : on vous propose cinq films qui vont avec.",
    start: "Trouver mon film",
  },
  quiz: {
    home: "Accueil",
    step: "Question {current} sur {total}",
    back: "Question précédente",
    restart: "Recommencer",
    noQuestions: "Le questionnaire n'est pas encore disponible.",
  },
  results: {
    title: "Nos suggestions",
    yourChoices: "Vos choix",
    why: "Pourquoi ce film",
    noOverview: "Pas de synopsis disponible.",
    unknownRuntime: "Durée inconnue",
    moreIdeas: "Autres idées",
    restart: "Recommencer",
    empty:
      "Aucun film ne correspond à ces choix pour l'instant. Essayez d'autres réponses !",
  },
  switchLanguage: "English",
  switchLanguageLabel: "Switch to English",
  tmdbNotice:
    "Ce produit utilise l'API TMDB mais n'est ni approuvé ni certifié par TMDB.",
  credits: "Développé par",
};

export type Dictionary = typeof fr;
