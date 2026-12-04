// One place for the details the legal pages depend on. Update these when they change.
export const LEGAL = {
  /** Product name used across the legal pages. */
  brand: 'Forgd',
  /** Full name, used where the operator is named formally. */
  fullName: 'Forgd Society',
  /** Live website address. */
  site: 'forgdsociety.com',
  /** Public support/privacy inbox. Empty until the domain is set up: pages then show a placeholder. */
  contactEmail: '',
  /** Where the operator is based and which law governs the Terms. */
  country: 'Egypt',
  courts: 'the courts of Cairo, Egypt',
  /** Minimum age to use Forgd. */
  minAge: 16,
  /** Date the current versions take effect. Change it whenever the text changes materially. */
  effective: '4 December 2026',
  /** Where the database and files are stored. */
  dataRegion: 'the European Union (Ireland)',
}

export const contactText = LEGAL.contactEmail || 'our support email (coming soon)'
