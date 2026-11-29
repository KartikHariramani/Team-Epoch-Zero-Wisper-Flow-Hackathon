/**
 * MediFlow Voice - Text Normalization Module
 * Normalizes speech recognition transcripts across Hindi (Devanagari & Romanized),
 * Marathi, and English.
 */

// Common Roman Hindi/Marathi phonetic spelling variations mapped to canonical forms
const PHONETIC_REPLACEMENTS: Array<[RegExp, string]> = [
  // Shortened forms & slang
  [/\bkb\b/gi, 'kab'],
  [/\baayga\b/gi, 'aayega'],
  [/\bayega\b/gi, 'aayega'],
  [/\baega\b/gi, 'aayega'],
  [/\baayegi\b/gi, 'aayegi'],
  [/\bkitna\s+tym\b/gi, 'kitna time'],
  [/\bkiti\s+veyl\b/gi, 'kiti vel'],
  [/\bmajha\b/gi, 'majha'],
  [/\bmazha\b/gi, 'majha'],
  [/\bdr\b/gi, 'doctor'],
  [/\bdoc\b/gi, 'doctor'],
  [/\bhain\s+kya\b/gi, 'hain kya'],
  [/\bhai\s+kya\b/gi, 'hain kya'],
  [/\bahet\s+ka\b/gi, 'ahet ka'],
  [/\bahe\s+ka\b/gi, 'ahet ka'],
  [/\bphir\s+se\b/gi, 'phir se'],
  [/\bdobara\b/gi, 'phir se'],
  [/\bpunha\b/gi, 'punha sanga'],
  [/\bplz\b/gi, 'please'],
  [/\bpls\b/gi, 'please'],
  [/\bparchi\b/gi, 'parchi'],
  [/\bpurjee\b/gi, 'parchi'],
  [/\bapointment\b/gi, 'appointment'],
  [/\bapntmnt\b/gi, 'appointment'],
  [/\btym\b/gi, 'time'],
  [/\bkitni\s+der\b/gi, 'kitna time'],
  [/\bkitna\s+samay\b/gi, 'kitna time']
];

/**
 * Normalizes input speech string by cleaning punctuation, excess whitespace,
 * and normalizing Romanized phonetic variants while strictly preserving Devanagari Unicode.
 */
export function normalizeSpeechText(text: string): string {
  if (!text || typeof text !== 'string') return '';

  let normalized = text
    .toLowerCase()
    .trim()
    // Remove punctuation marks, commas, question marks, exclamation, quotes, symbols
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?'"॥।]/g, ' ')
    // Replace multiple whitespace sequences with single space
    .replace(/\s+/g, ' ');

  // Apply Romanized phonetic mappings
  for (const [pattern, replacement] of PHONETIC_REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement);
  }

  return normalized.trim();
}
