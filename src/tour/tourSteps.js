// Gramene's gene-search tour: the site-specific search intro and wording,
// composed with the shared chapters from gramene-search-tour.
//
// The tour runs a real search from the search bar: it types a term and accepts
// a Plant Reactome pathway, then ANDs on one species or genome to reach an
// example gene. Expression and enrichment are shown for that genome too.
//
// Each site picks its script in SCRIPTS below (by `id` in its conf file):
//  - default: "Jasmonic acid biosynthesis", narrowed to Arabidopsis thaliana,
//    to reach LOX2 (AT3G45140), the lipoxygenase at the first committed step.
//    Arabidopsis is in every Gramene site, so this works anywhere.
//  - maize: the same pathway, narrowed to the B73 v5 reference genome, to
//    reach lox9 (Zm00001eb005920).
//  - oryza: "Regulation of seed size", narrowed with the trait "grain shape",
//    to reach GS3 (Os03g0407400).
//  - grapevine: "Flavonoid biosynthesis", the pathway behind berry colour,
//    tannins and flavonols, narrowed to the PN40024 reference genome, to reach
//    a chalcone synthase, the enzyme at the entry to the pathway.

import {
  createTourKit,
  resultSetSteps,
  geneSteps,
  refineSteps,
  viewsSteps,
  expressionSteps,
  setToolsSteps,
  revealTarget,
  waitForElement,
  waitFor,
  sleep
} from 'gramene-search-tour'

// A script: the search it runs, the genome it narrows to, the gene it opens,
// and the wording that names them. Suggestion objects are the filters the
// tour's searches produce; they are applied directly when a visitor jumps into
// the middle of the tour from the contents list, so every chapter has the
// result set its steps assume.
const DEFAULT_SCRIPT = {
  searchTerm: 'jasmonic',
  pathway: {
    fq_field: 'pathways__ancestors',
    fq_value: '1119332',
    name: 'Jasmonic acid biosynthesis',
    category: 'Plant Reactome: Pathway'
  },
  pathwayPhrase: 'the jasmonic acid biosynthesis pathway',
  species: {
    fq_field: 'taxonomy__ancestors',
    fq_value: 3702,
    name: 'Arabidopsis thaliana',
    category: 'Taxonomy'
  },
  speciesLabel: 'Arabidopsis thaliana',
  speciesGenes: 'the handful of Arabidopsis genes in the pathway',
  // gramene-search derives the reference from the largest anchor group in
  // /maps (barley, on the plants release); the tour's genes are Arabidopsis.
  taxon: 3702001,
  gene: 'AT3G45140',
  geneName: 'LOX2',
  geneBlurb:
    `AT3G45140 (LOX2, lipoxygenase 2) catalyses the first committed step of ` +
    `jasmonic acid biosynthesis in Arabidopsis leaves.`,
  family: 'the lipoxygenases',
  enrichmentTerms: 'GO, Plant Ontology or Trait Ontology terms'
}

const SCRIPTS = {
  // Grain size: the "Regulation of seed size" pathway, then the Trait Ontology
  // term "grain shape" as the second filter, which leaves a handful of
  // Nipponbare genes with GS3 among them (a species filter alone leaves more
  // than a page of genes, and the gene chapter needs GS3 on the first page).
  oryza: {
    // One word: "seed size" fills the suggestions with trait terms and the
    // pathway group drops out.
    searchTerm: 'seed',
    pathway: {
      fq_field: 'pathways__ancestors',
      fq_value: '9035605',
      name: 'Regulation of seed size',
      category: 'Plant Reactome: Pathway'
    },
    pathwayPhrase: 'the pathway that regulates seed size',
    species: {
      fq_field: 'TO__ancestors',
      fq_value: '2730',
      name: 'grain shape',
      category: 'Trait ontology'
    },
    narrow: {
      blurb: 'Add a trait, then read the evidence for one gene',
      title: 'Narrow with a second filter',
      content: (scope) =>
        `The pathway matches genes in ${scope.manyShort}. Any other term is just ` +
        `another filter, ANDed onto the first: we've added the Trait Ontology term ` +
        `"grain shape", which leaves the handful of rice genes in the pathway that ` +
        `are annotated with that trait: GS3 beside GW5, GL7 and GW8. Search for a ` +
        `trait name to find its suggestion.`
    },
    genomeLabel: 'the rice reference, Oryza sativa Japonica Nipponbare',
    taxon: 39947013,
    gene: 'Os03g0407400',
    geneName: 'GS3',
    geneBlurb:
      `Os03g0407400 (GS3, GRAIN SIZE 3) is a major gene for grain length and ` +
      `weight. It encodes a G-protein gamma subunit that limits grain growth, and ` +
      `varieties with a loss-of-function allele have long grains.`,
    family: 'the GS3-like G-protein gamma subunits',
    enrichmentTerms: 'GO, Plant Ontology or Trait Ontology terms'
  },
  // The default pathway, read in maize: lox9 is also the gene behind the
  // examples on the maize home page.
  maize: {
    ...DEFAULT_SCRIPT,
    species: {
      fq_field: 'taxonomy__ancestors',
      fq_value: 4577003,
      name: 'Zea mays B73 v5',
      category: 'Taxonomy'
    },
    speciesLabel: 'the maize reference genome, B73 v5',
    speciesGenes: 'the B73 genes in the pathway',
    taxon: 4577003,
    gene: 'Zm00001eb005920',
    geneName: 'lox9',
    geneBlurb:
      `Zm00001eb005920 (lox9, lipoxygenase 9) is one of the maize lipoxygenases ` +
      `in the pathway: they add oxygen to linolenic acid, the first step of ` +
      `jasmonic acid biosynthesis.`
  },
  grapevine: {
    searchTerm: 'flavonoid',
    pathway: {
      fq_field: 'pathways__ancestors',
      fq_value: '1119531',
      name: 'Flavonoid biosynthesis',
      category: 'Plant Reactome: Pathway'
    },
    pathwayPhrase:
      'the flavonoid biosynthesis pathway, which makes the anthocyanins, tannins ' +
      'and flavonols behind berry colour and wine character,',
    species: {
      fq_field: 'taxonomy__ancestors',
      fq_value: 29760020,
      name: 'Vitis vinifera ssp. vinifera PN40024 v4',
      category: 'Taxonomy'
    },
    speciesLabel: 'the grapevine reference genome, PN40024 v4',
    speciesGenes: 'the PN40024 genes in the pathway',
    taxon: 29760020,
    gene: 'Vitvi14g01449',
    geneName: 'chalcone synthase',
    geneBlurb:
      `Vitvi14g01449 (VIT_14s0068g00930 in the earlier annotation) is a ` +
      `chalcone synthase, the enzyme at the entry to the ` +
      `flavonoid pathway: every anthocyanin, tannin and flavonol in the berry ` +
      `starts with the chalcone it makes.`,
    family: 'the chalcone and stilbene synthases',
    // PN40024 v4 genes carry domains and pathways, but no GO terms yet.
    enrichmentTerms: 'protein domains or pathways (and GO terms, for genomes that have them)'
  }
}

// Oryza 19K-RGP serves the same rice genomes and genes, so it takes the rice
// script as it is.
SCRIPTS.oryza19k = SCRIPTS.oryza

// How each kind of site describes its own genome set.
const scopeOf = (siteId) =>
  !siteId || siteId === 'main'
    ? { all: 'every genome in Gramene', many: 'hundreds of plant genomes', manyShort: 'hundreds of genomes' }
    : { all: 'the genomes on this site', many: 'several of the genomes here', manyShort: 'several genomes' }

const SEARCH_INPUT = '#search-input'

/**
 * The step builder for one site (`id` from its conf file). Sites without a
 * script of their own get the default one.
 */
export function buildStepsFor(siteId) {
  const script = SCRIPTS[siteId] || DEFAULT_SCRIPT
  const scope = scopeOf(siteId)
  const SEARCH_TERM = script.searchTerm
  const PATHWAY_SUGGESTION = script.pathway
  const PATHWAY_LABEL = script.pathway.name
  const EXAMPLE_GENE = script.gene
  const EXAMPLE_GENE_NAME = script.geneName
  const GENE_SEARCH = [script.pathway, script.species]
  // "LOX2" reads as a name; "chalcone synthase" needs an article.
  const namedGene = /^[A-Za-z0-9]+$/.test(EXAMPLE_GENE_NAME)
  const theGene = namedGene ? EXAMPLE_GENE_NAME : `this ${EXAMPLE_GENE_NAME}`
  const chapterGene = namedGene ? EXAMPLE_GENE_NAME : `a ${EXAMPLE_GENE_NAME}`
  // The genome the expression and enrichment steps name; the same as the
  // narrowing filter unless that filter is not a genome.
  const genomeLabel = script.genomeLabel || script.speciesLabel
  const narrow = script.narrow || {
    blurb: 'Add a species, then read the evidence for one gene',
    title: 'Narrow to one species',
    content: (s) =>
      `The pathway matches genes in ${s.manyShort}. Adding a species is just ` +
      `another filter, ANDed onto the first: we've added ${script.speciesLabel}, ` +
      `which leaves ${script.speciesGenes}. Search for a ` +
      `species name to find its taxonomy suggestion.`
  }

  return function buildSteps(getProps) {
  const kit = createTourKit(getProps, {
    prefix: 'gramene',
    search: PATHWAY_SUGGESTION,
    taxon: script.taxon
  })

  // Suggestions render only while there is a query, so the panel and the
  // pathway button both wait on the fetch for SEARCH_TERM.
  const typeSearchTerm = async () => {
    kit.act('doChangeSuggestionsTab', 'gramene')
    kit.act('doChangeSuggestionsQuery', SEARCH_TERM)
    return waitFor(() => kit.findSuggestion(PATHWAY_LABEL), { timeout: 20000 })
  }

  return [
    // ── 1. Run the search, for real ───────────────────────────────────
    {
      chapter: { title: 'Run a search', blurb: 'Find genes by pathway, not by ID' },
      target: 'body',
      placement: 'center',
      title: 'Welcome to the gene search',
      content:
        `Let's run a real search together. We'll look for genes in ` +
        `${script.pathwayPhrase} across ${scope.all}, then use that ` +
        `result set to walk through the interface — the gene evidence tabs, ` +
        `TBrowse, and the tools for working on a whole set of genes at once.`,
      before: async () => {
        // Start from a clean slate so the demo is the same every time.
        kit.act('doClearGrameneFilters')
        kit.act('doClearSuggestions')
        window.scrollTo(0, 0)
        await sleep(200)
      }
    },
    {
      target: '#searchbar-parent',
      placement: 'bottom',
      title: 'Type what you are looking for',
      content:
        `Every search starts in this box. It accepts far more than gene IDs: gene ` +
        `names and synonyms, pathways, protein domains, ontology terms and species ` +
        `all work, and none of it is case sensitive. We've typed "${SEARCH_TERM}".`,
      before: async () => {
        await waitForElement(SEARCH_INPUT, { timeout: 8000 })
        await typeSearchTerm()
        return revealTarget('#searchbar-parent', { block: 'start' })
      }
    },
    {
      target: '.search-suggestions',
      placement: 'top',
      title: 'Suggestions, grouped and counted',
      content:
        `As you type, matching terms are grouped by what they are — pathways, ` +
        `ontology terms, gene names — and each one shows how many genes it would ` +
        `find. That number tells you whether a term is broad or specific before you ` +
        `commit to it.`,
      before: async () => {
        await typeSearchTerm()
        return revealTarget('.search-suggestions', { block: 'start' })
      }
    },
    {
      target: () => kit.findSuggestion(PATHWAY_LABEL),
      placement: 'bottom',
      title: 'Pick the pathway',
      content:
        `Under Plant Reactome: Pathway, "${PATHWAY_LABEL}" matches genes in ` +
        `${scope.many}. Choosing it turns the term into a search ` +
        `filter — that's what we'll do next.`,
      before: async () => {
        await typeSearchTerm()
        return revealTarget(() => kit.findSuggestion(PATHWAY_LABEL), { block: 'center' })
      }
    },

    // ── 2. The result set ─────────────────────────────────────────────
    ...resultSetSteps(kit, {
      chapter: { title: 'Read the results', blurb: 'Filters, distribution and the gene list' },
      filterLabel: PATHWAY_LABEL,
      // Perform the click the previous step pointed at; ensureSearch applies
      // the filter directly if it didn't happen (jumped here).
      enter: async () => {
        const btn = kit.findSuggestion(PATHWAY_LABEL)
        if (btn) btn.click()
        kit.act('doClearSuggestions')
      },
      copy: {
        neighborhood: {
          content:
            `Neighborhood takes the ten genes either side of each match along the ` +
            `chromosome — genomic context rather than homology. Picking the selected ` +
            `option again clears it, which is what happens as we leave this step, so ` +
            `the rest of the tour runs on the plain pathway genes.`
        }
      }
    }),

    // ── 3. One gene: LOX2 ─────────────────────────────────────────────
    {
      chapter: { title: `One gene: ${chapterGene}`, blurb: narrow.blurb },
      target: '.gramene-filter-container',
      placement: 'right',
      title: narrow.title,
      content: narrow.content(scope),
      before: async () => {
        if (!(await kit.ensureSearch(GENE_SEARCH))) return false
        await kit.ensureView('list', '.result-gene')
        return revealTarget('.gramene-filter-container', { block: 'start' })
      }
    },
    ...geneSteps(kit, {
      chapter: null,
      gene: EXAMPLE_GENE,
      search: GENE_SEARCH,
      copy: {
        card: {
          title: namedGene
            ? `${EXAMPLE_GENE_NAME} is one of these genes`
            : `One of these genes: ${chapterGene}`,
          content: `${script.geneBlurb} Let's look at the evidence behind it.`
        },
        pathways: {
          content:
            `Pathways is what put ${theGene} in this result set. ` +
            `The tree on the left lists every Plant Reactome pathway and reaction the ` +
            `gene takes part in; the diagram shows the selected one with the gene ` +
            `flagged.`
        },
        tree: {
          content:
            `Opening Homology draws the gene family tree in TBrowse, with the ` +
            `${script.family.replace(/^the /, '')} of ${scope.all}, and the multiple sequence ` +
            `alignment zone (MSA). Click a triangle to expand or collapse a branch, or ` +
            `a gene name for more details. Protein domains are color coded; zoom in to ` +
            `the amino acid sequence level.`
        }
      }
    }),

    // ── 4. Tools for the whole set ────────────────────────────────────
    ...refineSteps(kit, {
      chapter: { title: 'Refine the set', blurb: 'Count your results by category' }
    }),

    ...viewsSteps(kit, {
      chapter: { title: 'Views', blurb: 'Read the same genes another way' }
    }),

    ...expressionSteps(kit, {
      chapter: { title: 'Expression', blurb: 'Heatmap, parallel coordinates, brushing' },
      copy: {
        exprViz: {
          content:
            `Expression data is per genome, so this view opens on a tab per genome in ` +
            `your results that has expression studies. We've picked ` +
            `${genomeLabel}, and now need to choose which samples to plot.`
        }
      }
    }),

    ...setToolsSteps(kit, {
      chapter: {
        title: 'Enrichment, lists & export',
        blurb: 'Over-represented terms, your own gene lists, and taking data with you'
      },
      copy: {
        enrichment: {
          content:
            `Enrichment asks which ${script.enrichmentTerms} turn up ` +
            `in your results more often than chance would predict, with fold enrichment ` +
            `and an adjusted p-value for each. Pick the species on the left — we've ` +
            `selected ${genomeLabel}.`
        }
      }
    })
  ]
  }
}

export default buildStepsFor()
