const CONNECTORS = new Set([
  "a",
  "à",
  "às",
  "ao",
  "aos",
  "as",
  "com",
  "da",
  "das",
  "de",
  "do",
  "dos",
  "e",
  "em",
  "entre",
  "na",
  "nas",
  "no",
  "nos",
  "o",
  "os",
  "ou",
  "para",
  "pela",
  "pelas",
  "pelo",
  "pelos",
  "por",
  "sem",
  "sob",
  "sobre",
  "um",
  "uma",
]);

// Siglas que devem permanecer em caixa alta no título.
const ACRONYMS = new Set([
  "AGU",
  "ANAC",
  "ANATEL",
  "ANEEL",
  "ANS",
  "ANVISA",
  "API",
  "BACEN",
  "BNDES",
  "CAPES",
  "CC",
  "CDC",
  "CEBRASPE",
  "CESPE",
  "CF",
  "CLT",
  "CNJ",
  "CNMP",
  "CNPJ",
  "CNPQ",
  "CNU",
  "CP",
  "CPC",
  "CPF",
  "CPP",
  "CVM",
  "DPE",
  "DPU",
  "ECA",
  "ENEM",
  "FCC",
  "FGV",
  "IA",
  "IBFC",
  "IBGE",
  "IDECAN",
  "IDH",
  "INEP",
  "INSS",
  "IPCA",
  "IPEA",
  "LDO",
  "LGPD",
  "LOA",
  "LRF",
  "MEC",
  "MP",
  "MPE",
  "MPF",
  "MPT",
  "OAB",
  "PC",
  "PCD",
  "PF",
  "PGFN",
  "PIB",
  "PM",
  "PNE",
  "PPA",
  "PPP",
  "PRF",
  "QUADRIX",
  "RFB",
  "STF",
  "STJ",
  "SUS",
  "SUSEP",
  "TCE",
  "TCM",
  "TCU",
  "TI",
  "TJ",
  "TRF",
  "TRE",
  "TRT",
  "TSE",
  "TST",
  "UFRJ",
  "UF",
  "UNB",
  "UNICAMP",
  "USP",
  "VUNESP",
]);

const ROMAN_NUMERALS = new Set([
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
  "XIII",
  "XIV",
  "XV",
  "XVI",
  "XVII",
  "XVIII",
  "XIX",
  "XX",
]);

/**
 * Padroniza títulos e nomes de assuntos em Title Case em português,
 * preservando siglas, números e numerais romanos.
 */
export function formatTitleCase(value: string): string {
  if (!value) return "";

  return value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[\p{L}\p{N}]+/gu, (token: string, offset: number, fullText: string) => {
      const upperToken = token.toLocaleUpperCase("pt-BR");

      if (ACRONYMS.has(upperToken)) return upperToken;
      if (/^\d+$/.test(token)) return token;
      if (ROMAN_NUMERALS.has(upperToken) && token === upperToken) return token;

      const lowerToken = token.toLocaleLowerCase("pt-BR");
      const previousText = fullText.slice(0, offset).trimEnd();
      const atPhraseStart = previousText.length === 0 || /[:.!?–—(/-]$/.test(previousText);

      if (!atPhraseStart && CONNECTORS.has(lowerToken)) return lowerToken;

      return lowerToken.charAt(0).toLocaleUpperCase("pt-BR") + lowerToken.slice(1);
    });
}
