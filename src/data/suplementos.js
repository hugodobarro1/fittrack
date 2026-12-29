// `nivel`: si = merece la pena para ti · quiza = solo en tu caso concreto.
export const SUPLEMENTOS = {
  creatina: { n: "Creatina monohidrato", dosis: "5 g", con: "Desayuno", nivel: "si", defecto: false, env: 60,
    por: "Es el suplemento con mejor evidencia para ganar fuerza y masa muscular. No es imprescindible: es la única que te propondría. Todos los días, a cualquier hora.",
    fuente: "https://jissn.biomedcentral.com/articles/10.1186/s12970-017-0173-z", fn: "ISSN, 2017" },
  omega3: { n: "Omega-3 (EPA y DHA)", dosis: "1 g", nivel: "quiza", defecto: false, env: 60,
    por: "Tu menú ya lleva pescado azul una vez por semana, así que solo aporta en las semanas en que te lo saltes." },
  magnesio: { n: "Magnesio", dosis: "la del bote", nivel: "quiza", defecto: false, env: 60,
    por: "La avena, las legumbres y los frutos secos del menú ya aportan bastante; no hace falta si comes así." },
  vitd: { n: "Vitamina D3", dosis: "la de tu médico", nivel: "quiza", defecto: false, env: 60,
    por: "En menores de 50 años sanos no se recomienda tomarla por sistema. Pide una analítica antes si pisas poco la calle.",
    fuente: "https://pubmed.ncbi.nlm.nih.gov/38828931/", fn: "Endocrine Society, 2024" },
};
