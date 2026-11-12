/**
 * Plain-language help for the monetization management screens, in English and Spanish.
 *
 * Written for someone who has never priced software: what the thing does for them, with a concrete
 * example, and no operator jargon. Currency-specific figures are deliberately absent: amounts and
 * currencies come from the organization's References, never from this copy.
 *
 * A host overrides any entry through the `labels` prop of a management component.
 */

export const EN_HELP = {
  // ── Products ────────────────────────────────────────────────────────────
  product:
    "One of the platforms you charge for. Plans, features and usage all belong to exactly one product, so Sommatic's pricing never mixes with Veripass's.",
  productSlug:
    "The permanent name programs and pages use for this product. Renaming it would break everything already pointing at it.",
  aliases:
    'Other spellings of THIS SAME product that older code already uses, like "campus" for "my-campus". They let each old page migrate on its own schedule. Two different products can never share one.',
  productTags:
    "Labels other plans can build on. A package plan can include every plan of every product carrying a tag — so tagging a new product adds it to the package with no other edit.",
  defaultPolicy:
    'What happens when usage arrives for someone with no plan. "Refuse" turns it away. "Allow and record" lets it through and counts it — the safe way to turn metering on over a product people already use. "Subscribe to the default plan" puts them on the plan you choose below the first time they show up.',
  defaultPlan:
    "The plan someone is put on when they arrive without one. Any plan with a version on sale works — a free tier, a trial, a starter package.",
  operatingOrganization:
    "The organization that runs this product. Subscriptions handed out automatically belong to it, so its console and its usage reports can see them.",
  issuerProfile:
    "Who sells: the legal name, address and tax IDs printed as the issuer on every invoice of this product, plus the invoice number prefix.",
  collectionPolicy:
    "How unpaid invoices are chased. These are the terms every plan of this product sells with, unless a plan overrides them. Customers keep the terms they bought with.",
  paymentTerms: 'Days between issuing an invoice and charging it. 0 means "due today, charged today".',
  maxAttempts: "How many times a payment is tried in total, the first attempt included.",
  retryInterval: "How long to wait after a failed payment before trying again.",
  responseTimeout: "An attempt the payment provider has not answered after this long counts as failed.",
  onExhausted:
    '"Suspend the account" blocks the platform until the invoice is paid. "Move to another plan" ends the subscription and starts the plan you choose. "Keep it past due" only flags it.',
  meteringMode:
    'What happens if the pricing engine itself cannot answer in time. "Lenient" lets the operation through, flagged, so an outage here never stops the product. "Strict" refuses instead — for things that cost real money per operation.',
  unmappedTokens:
    "Product names still used somewhere in the platform that no registered product answers to. As long as this list has entries, some app is naming a product this registry has never heard of.",

  // ── Features ────────────────────────────────────────────────────────────
  feature:
    "One thing a plan can allow, limit or count. You define it once here; every plan then only fills in its value — which is what makes plans comparable side by side.",
  metric:
    'The exact word a program sends when reporting usage, like "workflow.runs.monthly". It must match character for character on both sides. Copy it from here — don\'t retype it.',
  valueType:
    "What kind of thing this is, decided once when you create it. It controls what a plan may put in its box: a number, an on/off, a choice, or just words.",
  quotaScope:
    'Whose allowance it is. "Shared by the subscriber" means one pool for the whole customer. "Per subject" gives each person or thing its own count — e.g. "100 queries per user per day".',
  resetPeriod: 'When the tally goes back to zero. "Never" makes it a fixed ceiling; monthly makes it an allowance that refills.',
  enforcement:
    "What happens at the ceiling: stop, warn but allow, just count, or allow and bill the extra. A plan can still override this per feature.",
  displayTemplate:
    'How a value becomes the sentence on the pricing card, e.g. "Up to {value} active {unit_plural}". Worded on the server so every page says it the same way.',
  displayOrder:
    "The position of this feature on every card of this product. One order for all plans, so the cards line up side by side.",

  // ── Plans & versions ────────────────────────────────────────────────────
  plan: "Something a customer can be on — Free, Pro, Enterprise. The plan is the name and the look; what it actually grants lives in its versions.",
  planSlug:
    'The permanent key pages style by — a landing shows "enterprise" as a wide banner and "pro" as the highlighted card. Part of the public contract.',
  planVersion:
    "A dated set of prices and rules. You never edit a plan in place: you draft a new version, publish it, then make it the one on sale. That is how you always know what you were selling in March.",
  versionDraft: "Yours to change. Nobody can see it or buy it yet.",
  versionPublished: "Frozen. It can no longer be edited, but it is not on sale yet either.",
  versionActive: "The one people currently see and buy. Exactly one per plan.",
  versionDeprecated: "No longer offered. Customers who bought it keep exactly what they bought, for as long as they stay on it.",
  rulesTheyKeep:
    "The rules a customer was given the day they subscribed are written onto their subscription. Changing the plan afterwards never changes what they already bought — moving them is always a deliberate step you take.",
  cardVariant:
    "How the card is drawn on the pricing page: a standard card, the highlighted one, or a wide banner across the bottom (the usual Enterprise treatment).",
  highlight: 'The "Most popular" treatment: a tinted card with a chip. One per page reads best.',
  excludedFeature:
    "Shown on the card with a line through it, so people see what a higher plan would give them. Different from hiding it, which leaves it off the card completely.",
  hiddenFeature: "Not on this plan's card at all. Use it when mentioning the feature makes no sense on this tier.",
  unlimitedValue:
    "No ceiling at all. Different from an empty box, which means you have not decided yet — and nothing undecided can be published.",

  // ── Composition ─────────────────────────────────────────────────────────
  composition:
    'What this plan inherits from other plans. A package can say "everything Pro gives, but double the runs" without restating Pro — and without drifting from it when Pro changes.',
  includePlan: "Inherit everything one specific plan grants, then adjust it below.",
  includeTag:
    "Inherit from EVERY active plan carrying a tag. A product tagged later joins the package on its own — this is what keeps a cross-platform package from being a fixed list.",
  precedence:
    "When two sources grant the same feature, the higher number wins. This plan's own values always win over anything inherited.",
  versionBinding:
    '"Follow active" keeps inheriting whatever the source plan currently sells. "Pin" freezes to one specific version of it. Either way, existing customers keep what they bought.',
  overrides:
    'Adjustments to what a source contributes: replace a value, multiply it (×2 for "double what Pro gives"), remove its ceiling, show it struck through, or drop it entirely.',

  // ── Prices ──────────────────────────────────────────────────────────────
  amountMinor:
    "The price as a whole number in the currency's smallest unit — a currency without decimals counts whole units, one with cents counts cents. Whole numbers only, so money never suffers rounding errors.",
  perMonthFigure:
    "The monthly number an annual plan advertises. It is stored, not calculated — the rounding of a discount is a pricing decision, not arithmetic.",
  discountBadge:
    'The "-15%" chip on the cycle toggle. Display only; publishing warns you if it disagrees with the stored figures, but the stored figures always win.',
  overagePrice:
    "What usage over the allowance costs, in the plan's currency and smallest unit, per block — e.g. 500 per 100 runs. Incomplete blocks are charged as full. Empty means extra usage is never billed.",
  currency: "The currency every price of this version is charged in. One version, one currency.",
  priceSuffix: 'The words after the number, per language — e.g. "per month (billed yearly)".',

  // ── Subscriptions & usage ───────────────────────────────────────────────
  subscription: "One customer on one plan, with the rules they were given that day.",
  subjectIdentity:
    "Who the subscription belongs to — a Veripass identity, which can be an organization or a single person. Some products bill a company; others bill an individual.",
  coveredProducts:
    "Every product this subscription grants something in, including those reached through inheritance. A package bought in Sommatic can still authorize usage in Veripass.",
  behindVersions:
    "The plan has newer rules than this customer is on. That is normal and safe — they keep what they bought until you move them.",
  migrate:
    "Move a customer onto the plan's newer rules. It previews first and warns you when an allowance would land below what they have already used — applying that unseen is how support tickets are born.",
  usageCounter:
    "The running tally for one customer and one metric this period. The tally IS the allowance: at the limit the engine starts answering no, and when the period rolls over a fresh tally starts by itself.",
  usedVsLimit: "What they have consumed against what their plan allows. The bar turns amber near the top and red past it.",
  rejectedCount:
    "How much was asked for and refused. A number that keeps growing is your best upgrade signal — someone is hitting their ceiling.",
  invoices:
    "Every invoice this subscription has received: the plan fee of each period plus any usage over the allowance. Paying outside the payment provider? Mark it paid here.",
  markPaid:
    "Records a payment received outside the payment provider — a wire transfer, for example. The amount must be the full balance.",
  voidInvoice: "Cancels an invoice issued by mistake. It keeps its number and stays in the history, marked void.",
  usageTester:
    "Ask the engine exactly what a program would be told right now, without counting anything. What you see here is character for character what the API returns.",
};
export const EN_INTRO = {
  plans: {
    title: "Plans",
    lead: "The things people can be on. Each plan has a name, a look, and versions that carry its prices and rules — you edit a draft, publish it, and only then put it on sale.",
    example: "For example: Free at $0, Pro at $16 a month, and a package plan that inherits Pro doubled.",
  },
  features: {
    title: "Feature catalog",
    lead: "Everything a plan can allow, limit or count, defined once per product so every plan describes the same things in the same words.",
    example: 'For example: define "workflow runs / month" once here; Free then says 2,000 and Pro says 25,000.',
  },
  subscriptions: {
    title: "Subscriptions",
    lead: "Who is on which plan, with the exact rules they were given when they joined. Changing a plan later never touches them — moving a customer is always a step you take deliberately, with a preview first.",
    example: "For example: Acme is on Pro as sold in March, even though Pro got more expensive in May.",
  },
  usage: {
    title: "Usage",
    lead: "What each customer has consumed this period, next to what their plan allows. The tally is the allowance — when it reaches the limit, the engine starts saying no, and a new period starts a fresh tally on its own.",
    example: "Use the tester below to see exactly what a program reporting usage would be told right now.",
  },
  products: {
    title: "Products",
    lead: "The platforms you charge for. Everything else belongs to one of them — open a product to manage its plans, feature catalog and subscriptions in one place.",
    example:
      'For example: Link Loom (the open-source framework) and Link Loom Cloud (the paid cloud) are two different products — old spellings like "llc" live on as aliases.',
  },
};
export const EN_STUDIO_INTRO = {
  composer: {
    title: "What this plan grants",
    lead: "Every feature of the product, with this plan's answer for each: a value, unlimited, shown struck through, or left off the card. Inherited values show where they came from.",
    example: 'Rows marked "from Pro" are inherited — override one to give this plan its own answer.',
  },
  composition: {
    title: "What this plan inherits",
    lead: "A plan can include other plans — of this product or another — and adjust what it inherits. Its own values always win.",
    example: 'For example: include Sommatic Pro with runs ×2, plus every plan tagged "ecosystem-premium".',
  },
  pricing: {
    title: "What it costs",
    lead: "One price per billing cycle, stored as exact whole numbers. The annual per-month figure is stored too, not calculated, so the rounding is always yours.",
    example: "For example: $16 monthly, and $13.60/month billed yearly with the -15% badge.",
  },
  preview: {
    title: "What the customer sees",
    lead: "This card is rendered by the same engine that renders the public pricing page — it cannot drift from what a customer will get.",
    example: "Save your draft to refresh it.",
  },
  versions: {
    title: "Versions",
    lead: "Each version is a dated set of prices and rules. Publishing freezes a draft; activating puts it on sale. Neither ever changes what existing customers already bought.",
    example: "Duplicate the active version to start a new draft from where it stands.",
  },
};
