import type { RECORD_STRING_KEYS } from '@promisetracker/contract'

type Text = Record<(typeof RECORD_STRING_KEYS)[number], string>

/** The default text for the pages about one record, in English and French. */
export const RECORD_DEFAULTS: { en: Text; fr: Text } = {
  en: {
    whatIsPromise: 'What is a promise on this site?',
    whatIsPromiseBody:
      'A promise is a specific commitment made in public by a person elected to office, in a manifesto, a plan, a speech or a post, that can be checked against evidence. Each one links to the document where it was made. Vague aspirations and statements of values are not tracked.',
    // Actor
    keyPromise: 'Key promise · chosen by an editor',
    openPromise: 'Open this promise',
    whyThis: 'Why this one',
    whyThin:
      'An editor still picks it even when there are only {n} to pick from, because the choice is about what matters most to the people this office serves rather than about how long the list is.',
    changedNote:
      '{n} promises have changed rating in the last year. The rating history on each one shows when and why.',
    recordReviewed: 'Last reviewed {date}',
    keptLine: 'Promise kept',
    keptOf: '{k} of {n}',
    ofPromisesKept: 'of {n} promises kept',
    thinRecordNote:
      '{k} kept out of {n} reads as {p} per cent, which sounds like a finding when it is barely a sample. So there is no bar, no percentage, and no row for the ratings that have nothing in them.',
    promiseList: 'Promise list',
    wasRating: 'Was {rating}',
    changedOn: 'Changed {date}',
    archivedRecord: 'Archived record',
    archivedLine: 'This term ended on {date}. The record is closed and is kept for reference.',
    successor: 'Who holds this seat now →',
    archivedPast: 'Past',
    archivedFinal: 'Final',
    whySummary: 'Why a summary and not just the numbers',
    whySummaryBody:
      'It turns an archived page into a finished record rather than one that has gone quiet. Without it a visitor cannot tell whether the last rating is a verdict or the last time anybody looked.',
    finalList: 'Promise list · final ratings',
    finalDate: 'Final {date}',
    // Claim
    promisedBy: 'Promised by',
    whereSaid: 'Where they said it',
    ratingAndDate: 'Rating and date',
    reviewedLabel: 'Last reviewed',
    firstPublished: 'First published',
    ratingChanges: 'Rating changes',
    howDecided: 'How a rating is decided →',
    promiseMade: 'Promise made',
    timelineDeadline: 'Deadline',
    toNow: '{date} to now',
    allCited: '{n} sources, all cited',
    oneCited: '1 source, cited',
    citeTitle: 'Cite this promise',
    citeText: '“{title}”, PromiseTracker, rated {rating}, reviewed {date}. {url}',
    claimAnalysis: 'Analysis',
    readArticle: 'Read the article →',
    submitUpdate: 'Submit an update',
    seenBody:
      'New evidence, a correction, or a note that something has changed. You contribute; an editor decides what changes the record.',
    evidenceDocument: 'Document',
    evidenceDataset: 'Dataset',
    evidenceSocialPost: 'Social post',
    evidenceArticle: 'Article',
    evidenceOpen: 'Open on {host} →',
    // Rating history
    historyHeading: 'How this rating changed',
    historyLede:
      'Every rating this promise has carried, when it changed, what changed it, and which source was added at the time. The log is append-only: a rating is never overwritten, and a correction is recorded as an entry of its own rather than as an edit to an existing one.',
    historyDate: 'Date',
    historyFrom: 'From',
    historyTo: 'To',
    historyWhy: 'Why it changed, and the source added',
    historyNote1Title: 'A correction is an entry, not an edit',
    historyNote1:
      'A row that reads Correction in the From column means nothing was un-published. The old figure stays in the log so that anyone who cited it can see what changed and when, which is the whole point of keeping the log in the first place.',
    historyNote2Title: 'Every change names its source',
    historyNote2:
      'A rating that moved without a source arriving is a judgement rather than a finding. Requiring the link in this column is what keeps the two apart, and it is why the column cannot be optional.',
    historyNote3Title: 'What is not here',
    historyNote3:
      'No editor names. Attribution for a rating sits with PromiseTracker rather than with an individual, and in some markets naming the person who rated a sitting governor puts them at risk.',
    // Submit an update
    addAnother: 'Add another photo or PDF',
    // Article
    articleAbout: 'What this is about',
  },
  fr: {
    whatIsPromise: 'Qu’est-ce qu’une promesse ici ?',
    whatIsPromiseBody:
      'Une promesse est un engagement précis pris en public par une personne élue, dans un programme, un plan, un discours ou une publication, et vérifiable à partir de preuves. Chacune renvoie au document où elle a été faite. Les vœux vagues et les déclarations de valeurs ne sont pas suivis.',
    // Actor
    keyPromise: 'Promesse clé · choisie par un rédacteur',
    openPromise: 'Ouvrir cette promesse',
    whyThis: 'Pourquoi celle-ci',
    whyThin:
      'Un rédacteur la choisit même lorsqu’il n’y en a que {n}, car le choix porte sur ce qui compte le plus pour les personnes que sert ce mandat, pas sur la longueur de la liste.',
    changedNote:
      '{n} promesses ont changé d’évaluation au cours de l’année. L’historique de chacune montre quand et pourquoi.',
    recordReviewed: 'Dernier examen le {date}',
    keptLine: 'Promesse tenue',
    keptOf: '{k} sur {n}',
    ofPromisesKept: 'promesse tenue sur {n}',
    thinRecordNote:
      '{k} sur {n} se lit comme {p} pour cent, ce qui ressemble à un constat alors que c’est à peine un échantillon. Il n’y a donc ni barre, ni pourcentage, ni ligne pour les évaluations vides.',
    promiseList: 'Liste des promesses',
    wasRating: 'Était {rating}',
    changedOn: 'Modifiée le {date}',
    archivedRecord: 'Dossier archivé',
    archivedLine: 'Ce mandat a pris fin le {date}. Le dossier est clos et conservé pour référence.',
    successor: 'Qui occupe ce siège aujourd’hui →',
    archivedPast: 'Passé',
    archivedFinal: 'Définitif',
    whySummary: 'Pourquoi un bilan et pas seulement des chiffres',
    whySummaryBody:
      'Il fait d’une page archivée un dossier achevé plutôt qu’un dossier devenu silencieux. Sans lui, impossible de savoir si la dernière évaluation est un verdict ou simplement la dernière fois que quelqu’un a regardé.',
    finalList: 'Liste des promesses · évaluations définitives',
    finalDate: 'Définitive {date}',
    // Claim
    promisedBy: 'Promis par',
    whereSaid: 'Où elle l’a dit',
    ratingAndDate: 'Évaluation et date',
    reviewedLabel: 'Dernier examen',
    firstPublished: 'Première publication',
    ratingChanges: 'Changements d’évaluation',
    howDecided: 'Comment une évaluation est décidée →',
    promiseMade: 'Promesse faite',
    timelineDeadline: 'Échéance',
    toNow: '{date} à ce jour',
    allCited: '{n} sources, toutes citées',
    oneCited: '1 source, citée',
    citeTitle: 'Citer cette promesse',
    citeText: '« {title} », PromiseTracker, évaluée {rating}, examinée le {date}. {url}',
    claimAnalysis: 'Analyse',
    readArticle: 'Lire l’article →',
    submitUpdate: 'Proposer une mise à jour',
    seenBody: 'Vous contribuez ; c’est un rédacteur qui décide de ce qui modifie le registre.',
    evidenceDocument: 'Document',
    evidenceDataset: 'Jeu de données',
    evidenceSocialPost: 'Publication',
    evidenceArticle: 'Article',
    evidenceOpen: 'Ouvrir sur {host} →',
    // Rating history
    historyHeading: 'Évolution de cette évaluation',
    historyLede:
      'Chaque évaluation qu’a portée cette promesse, quand elle a changé, pourquoi, et quelle source a été ajoutée. Le journal ne fait qu’ajouter : une évaluation n’est jamais écrasée, et une correction est consignée comme une entrée à part entière.',
    historyDate: 'Date',
    historyFrom: 'De',
    historyTo: 'À',
    historyWhy: 'Pourquoi elle a changé, et la source ajoutée',
    historyNote1Title: 'Une correction est une entrée, pas une modification',
    historyNote1:
      'Une ligne marquée Correction dans la colonne De signifie que rien n’a été dépublié. L’ancien chiffre reste au journal, pour que quiconque l’a cité puisse voir ce qui a changé et quand.',
    historyNote2Title: 'Chaque changement nomme sa source',
    historyNote2:
      'Une évaluation qui bouge sans qu’une source arrive est un jugement, pas un constat. Exiger le lien dans cette colonne permet de distinguer les deux.',
    historyNote3Title: 'Ce qui n’est pas ici',
    historyNote3:
      'Aucun nom de rédacteur. L’évaluation est attribuée à PromiseTracker et non à une personne : dans certains pays, nommer celui qui a évalué un gouverneur en exercice le met en danger.',
    // Submit an update
    addAnother: 'Ajouter une autre photo ou un PDF',
    // Article
    articleAbout: 'De quoi il s’agit',
  },
}
