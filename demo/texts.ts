// Every text of the demo page, in Greek and English. The tree's own texts come from the package's
// locales; names and places stay as the file writes them.
import type { Lang } from "./logic";

export type DemoTexts = {
  title: string;
  lead: string;
  /** The package names in it are shown as code. */
  about: string;
  source: string;
  language: string;
  theme: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  sampleSource: string;
  treeLabel: (name: string) => string;
  docTitle: (name: string) => string;
  docTitleOwn: string;
  footer: string;
  /** "GitHub" in it is a link to the repository. */
  licence: string;
  personLabel: string;
  compareLabel: string;
  pickFromList: string;
  born: string;
  died: string;
  relationTo: (name: string) => string;
  samePerson: string;
  unrelated: string;
  also: string;
  compareWithThis: string;
  ownTitle: string;
  ownText: string;
  fileLabel: string;
  downloadSample: string;
  backToSample: string;
  /** Said once the reader has gone back to the sample. */
  sampleBack: string;
  fileSource: (name: string, count: number) => string;
  loaded: (name: string) => string;
  problems: (count: number) => string;
  problemsNote: string;
  /** After the first problems listed: how many more the file has. */
  moreProblems: (count: number) => string;
  unreadable: (name: string) => string;
  noPeople: (name: string) => string;
  cannotShow: (name: string) => string;
};

export const texts: Record<Lang, DemoTexts> = {
  en: {
    title: "Family tree",
    lead: "One person's family as a tree you scroll, not drag or zoom. Click anyone to bring them to the middle.",
    about:
      "A live demo of the React component @enikakis99/family-tree, with @enikakis99/kinship for the relationships.",
    source: "Source and documentation",
    language: "Language",
    theme: "Theme",
    themeSystem: "System",
    themeLight: "Light",
    themeDark: "Dark",
    sampleSource:
      "The Karydas family: 42 invented people over six generations, with a remarriage, half-siblings and a marriage between second cousins.",
    treeLabel: (name) => `The family of ${name}`,
    docTitle: (name) => `${name} · Family tree`,
    docTitleOwn: "Your tree · Family tree",
    footer: "Everyone in the sample family is invented.",
    licence: "Source on GitHub, under the MIT licence.",
    personLabel: "Person in the middle",
    compareLabel: "Relationships to",
    pickFromList: "Pick a name from the list.",
    born: "Born",
    died: "Died",
    relationTo: (name) => `Relationship to ${name}`,
    samePerson: "Everyone is compared with this person.",
    unrelated: "No chain of parents, children or marriages joins them in this tree.",
    also: "Also",
    compareWithThis: "Compare everyone with this person",
    ownTitle: "Try your own tree",
    ownText:
      "Open a GEDCOM file (.ged), the format most genealogy programs export. It is read here, in your browser: nothing is uploaded.",
    fileLabel: "GEDCOM file",
    downloadSample: "Download the sample file",
    backToSample: "Back to the sample family",
    sampleBack: "The sample family is back.",
    fileSource: (name, count) => `${name}: ${count === 1 ? "1 person" : `${count} people`}, read in your browser.`,
    loaded: (name) => `Loaded ${name}. No problems found.`,
    problems: (count) => (count === 1 ? "1 problem found in the file" : `${count} problems found in the file`),
    problemsNote: "Links that cannot be used are skipped, so parts of the tree may look odd until the file is fixed.",
    moreProblems: (count) => `and ${count} more`,
    unreadable: (name) => `${name} could not be read. Try opening it again.`,
    noPeople: (name) => `No people found in ${name}. Is it a GEDCOM file?`,
    cannotShow: (name) => `${name} could not be shown, so the sample family is back.`,
  },
  el: {
    title: "Οικογενειακό δέντρο",
    lead: "Η οικογένεια ενός προσώπου σε δέντρο που το κυλάς, χωρίς σύρσιμο και ζουμ. Πάτησε σε ένα όνομα για να έρθει στο κέντρο.",
    about: "Ζωντανό demo του React component @enikakis99/family-tree, με το @enikakis99/kinship για τις συγγένειες.",
    source: "Κώδικας και τεκμηρίωση",
    language: "Γλώσσα",
    theme: "Θέμα",
    themeSystem: "Συστήματος",
    themeLight: "Φωτεινό",
    themeDark: "Σκοτεινό",
    sampleSource:
      "Η οικογένεια Καρύδα: 42 φανταστικά πρόσωπα σε έξι γενιές, με δεύτερο γάμο, ετεροθαλή αδέρφια και γάμο δεύτερων ξαδέρφων.",
    treeLabel: (name) => `Η οικογένεια: ${name}`,
    docTitle: (name) => `${name} · Οικογενειακό δέντρο`,
    docTitleOwn: "Το δέντρο σου · Οικογενειακό δέντρο",
    footer: "Όλα τα πρόσωπα της οικογένειας του δείγματος είναι φανταστικά.",
    licence: "Ο κώδικας στο GitHub, με άδεια MIT.",
    personLabel: "Πρόσωπο στο κέντρο",
    compareLabel: "Συγγένεια με",
    pickFromList: "Διάλεξε ένα όνομα από τη λίστα.",
    born: "Γέννηση",
    died: "Θάνατος",
    relationTo: (name) => `Συγγένεια με: ${name}`,
    samePerson: "Με αυτό το πρόσωπο συγκρίνονται όλοι.",
    unrelated: "Σε αυτό το δέντρο δεν τους συνδέει καμία αλυσίδα γονέων, παιδιών ή γάμων.",
    also: "Επίσης",
    compareWithThis: "Σύγκριση όλων με αυτό το πρόσωπο",
    ownTitle: "Δοκίμασε το δικό σου δέντρο",
    ownText:
      "Άνοιξε ένα αρχείο GEDCOM (.ged), τη μορφή που εξάγουν τα περισσότερα προγράμματα γενεαλογίας. Διαβάζεται εδώ, στον browser σου· δεν ανεβαίνει πουθενά.",
    fileLabel: "Αρχείο GEDCOM",
    downloadSample: "Κατέβασε το αρχείο του δείγματος",
    backToSample: "Πίσω στην οικογένεια του δείγματος",
    sampleBack: "Επέστρεψε η οικογένεια του δείγματος.",
    fileSource: (name, count) =>
      `${name}: ${count === 1 ? "1 πρόσωπο" : `${count} πρόσωπα`}, διαβάστηκε στον browser σου.`,
    loaded: (name) => `Άνοιξε το ${name}. Δεν βρέθηκαν προβλήματα.`,
    problems: (count) => (count === 1 ? "1 πρόβλημα στο αρχείο" : `${count} προβλήματα στο αρχείο`),
    problemsNote:
      "Οι σύνδεσμοι που δεν μπορούν να χρησιμοποιηθούν παραλείπονται, οπότε κάποια σημεία του δέντρου μπορεί να φαίνονται παράξενα μέχρι να διορθωθεί το αρχείο.",
    moreProblems: (count) => `και ${count} ακόμη`,
    unreadable: (name) => `Το ${name} δεν διαβάστηκε. Δοκίμασε να το ανοίξεις ξανά.`,
    noPeople: (name) => `Δεν βρέθηκαν πρόσωπα στο ${name}. Είναι αρχείο GEDCOM;`,
    cannotShow: (name) => `Το ${name} δεν μπόρεσε να εμφανιστεί, οπότε επέστρεψε η οικογένεια του δείγματος.`,
  },
};
