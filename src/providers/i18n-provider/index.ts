import type { I18nProvider } from "@refinedev/core";

/**
 * French-only translations for the Refine admin (the admin is French-only;
 * the public site has its own FR/EN setup). Keys not listed here fall back to
 * Refine's English default message.
 */
const fr: Record<string, string> = {
  // Resource names, used inside notifications ("{{resource}}")
  "questions.questions": "question",
  "answers.answers": "réponse",
  "films.films": "film",
  "film_answers.film_answers": "étiquette",

  // Buttons
  "buttons.create": "Créer",
  "buttons.edit": "Modifier",
  "buttons.show": "Voir",
  "buttons.list": "Liste",
  "buttons.clone": "Dupliquer",
  "buttons.save": "Enregistrer",
  "buttons.delete": "Supprimer",
  "buttons.refresh": "Actualiser",
  "buttons.cancel": "Annuler",
  "buttons.confirm": "Êtes-vous sûr ?",
  "buttons.undo": "Annuler l'action",
  "buttons.clear": "Effacer",
  "buttons.apply": "Appliquer",
  "buttons.logout": "Déconnexion",
  "buttons.import": "Importer",
  "buttons.export": "Exporter",
  "buttons.notAccessTitle": "Vous n'avez pas l'autorisation d'accéder à cette action",

  // Notifications
  "notifications.success": "Succès",
  "notifications.error": "Erreur (code {{statusCode}})",
  "notifications.createSuccess": "Création réussie : {{resource}}",
  "notifications.createError":
    "Erreur lors de la création : {{resource}} (code {{statusCode}})",
  "notifications.editSuccess": "Modification enregistrée : {{resource}}",
  "notifications.editError":
    "Erreur lors de la modification : {{resource}} (code {{statusCode}})",
  "notifications.deleteSuccess": "Suppression réussie : {{resource}}",
  "notifications.deleteError":
    "Erreur lors de la suppression : {{resource}} (code {{statusCode}})",
  "notifications.undoable": "Vous avez {{seconds}} secondes pour annuler",

  warnWhenUnsavedChanges:
    "Voulez-vous vraiment quitter la page ? Vos modifications ne sont pas enregistrées.",

  // Error page
  "pages.error.title": "Page introuvable.",
  "pages.error.description": "La page que vous cherchez n'existe pas.",
  "pages.error.info":
    "Le composant « {{action}} » n'est peut-être pas déclaré pour la ressource « {{resource}} ».",
  "pages.error.backHome": "Retour à l'accueil",

  // Table filters
  "table.filter.text.placeholder": "Filtrer…",
  "table.filter.numeric.placeholder": "Filtrer…",
  "table.filter.combobox.placeholder": "Choisir…",
  "table.filter.combobox.search": "Rechercher…",
  "table.filter.operator.placeholder": "Rechercher un opérateur…",
  "table.filter.operator.eq": "Égal à",
  "table.filter.operator.eqs": "Égal à (sensible à la casse)",
  "table.filter.operator.ne": "Différent de",
  "table.filter.operator.nes": "Différent de (sensible à la casse)",
  "table.filter.operator.lt": "Inférieur à",
  "table.filter.operator.gt": "Supérieur à",
  "table.filter.operator.lte": "Inférieur ou égal à",
  "table.filter.operator.gte": "Supérieur ou égal à",
  "table.filter.operator.in": "Fait partie de",
  "table.filter.operator.nin": "Ne fait pas partie de",
  "table.filter.operator.ina": "Fait partie de (sensible à la casse)",
  "table.filter.operator.nina": "Ne fait pas partie de (sensible à la casse)",
  "table.filter.operator.noResults": "Aucun opérateur trouvé.",
  "table.filter.combobox.noResults": "Aucun résultat.",
  "table.filter.operator.contains": "Contient",
  "table.filter.operator.ncontains": "Ne contient pas",
  "table.filter.operator.containss": "Contient (sensible à la casse)",
  "table.filter.operator.ncontainss": "Ne contient pas (sensible à la casse)",
  "table.filter.operator.between": "Entre",
  "table.filter.operator.nbetween": "Pas entre",
  "table.filter.operator.null": "Est vide",
  "table.filter.operator.nnull": "N'est pas vide",
  "table.filter.operator.startswith": "Commence par",
  "table.filter.operator.nstartswith": "Ne commence pas par",
  "table.filter.operator.startswiths": "Commence par (sensible à la casse)",
  "table.filter.operator.nstartswiths": "Ne commence pas par (sensible à la casse)",
  "table.filter.operator.endswith": "Se termine par",
  "table.filter.operator.nendswith": "Ne se termine pas par",
  "table.filter.operator.endswiths": "Se termine par (sensible à la casse)",
  "table.filter.operator.nendswiths": "Ne se termine pas par (sensible à la casse)",
};

function interpolate(message: string, params?: Record<string, unknown>) {
  if (!params) return message;
  return message.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name) =>
    params[name] !== undefined ? String(params[name]) : match
  );
}

export const i18nProvider: I18nProvider = {
  // Refine calls translate(key, defaultMessage) or translate(key, options, defaultMessage)
  translate: (key, options, defaultMessage) => {
    const params =
      options && typeof options === "object" ? (options as Record<string, unknown>) : undefined;
    const fallback = typeof options === "string" ? options : defaultMessage;
    const message = fr[key] ?? fallback ?? key;
    return interpolate(message, params);
  },
  changeLocale: () => Promise.resolve(),
  getLocale: () => "fr",
};
