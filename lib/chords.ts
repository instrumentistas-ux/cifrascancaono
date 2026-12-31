import type { ChordLine } from './types';

export const CHROMATIC_NOTES = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const;

const NOTE_INDEX: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

export function transposeKeyName(key: string, offset: number): string {
  const match = key.trim().match(/^([A-G])(#|b)?(.*)$/);
  if (!match) return key;
  const [, base, acc = '', suffix = ''] = match;
  const idx = NOTE_INDEX[base + acc];
  if (idx === undefined) return key;
  const next = (idx + offset + 120) % 12;
  return `${CHROMATIC_NOTES[next]}${suffix}`;
}

export function transposeChordLine(chordLine: string, offset: number): string {
  if (offset === 0) return chordLine;
  return chordLine.replace(/([A-G])(#|b)?/g, (_, base: string, acc: string | undefined) => {
    const idx = NOTE_INDEX[base + (acc || '')];
    if (idx === undefined) return base + (acc || '');
    const next = (idx + offset + 120) % 12;
    return CHROMATIC_NOTES[next];
  });
}

export function keyDelta(fromKey: string, toKey: string): number {
  const fromMatch = fromKey.trim().match(/^([A-G])(#|b)?/);
  const toMatch = toKey.trim().match(/^([A-G])(#|b)?/);
  if (!fromMatch || !toMatch) return 0;
  const a = NOTE_INDEX[fromMatch[1] + (fromMatch[2] || '')];
  const b = NOTE_INDEX[toMatch[1] + (toMatch[2] || '')];
  if (a === undefined || b === undefined) return 0;
  return (b - a + 12) % 12;
}

const CHORD_TOKEN_RE =
  /^[A-G](#|b)?(m|maj|min|dim|aug|sus|add)?[0-9]{0,2}(\/[A-G](#|b)?)?(\([0-9#b+]+\))?$/;

export function isLikelyChordLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;
  const matches = tokens.filter((t) => CHORD_TOKEN_RE.test(t));
  return matches.length > 0 && matches.length / tokens.length >= 0.7;
}

export function parseChordSheetInput(raw: string): {
  lines: ChordLine[];
  formatLabel: string;
} {
  const rawLines = raw.replace(/\r\n/g, '\n').split('\n');
  const hasInlineBars = raw.includes('|');

  if (hasInlineBars) {
    const lines: ChordLine[] = [];
    for (const line of rawLines) {
      if (!line.trim()) continue;
      let chordsLine = '';
      let lyricsLine = '';
      let cursor = 0;
      const re = /\|([^|]+)\|/g;
      let match: RegExpExecArray | null;
      while ((match = re.exec(line)) !== null) {
        const textBefore = line.slice(cursor, match.index);
        if (textBefore) {
          lyricsLine += textBefore;
          while (chordsLine.length < lyricsLine.length) chordsLine += ' ';
        }
        const chord = match[1].trim();
        chordsLine += chord + ' ';
        cursor = re.lastIndex;
      }
      const tail = line.slice(cursor);
      lyricsLine += tail;
      lines.push({
        chords: chordsLine.trimEnd(),
        lyrics: lyricsLine.trim(),
      });
    }
    return {
      lines: lines.length > 0 ? lines : [{ chords: '', lyrics: raw.trim() }],
      formatLabel: 'Formato: acordes entre | |',
    };
  }

  const lines: ChordLine[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const current = rawLines[i];
    if (!current.trim()) continue;
    if (isLikelyChordLine(current)) {
      const next = rawLines[i + 1];
      if (next !== undefined && next.trim() && !isLikelyChordLine(next)) {
        lines.push({ chords: current, lyrics: next.trim() });
        i++;
      } else {
        lines.push({ chords: current, lyrics: '' });
      }
    } else {
      lines.push({ chords: '', lyrics: current.trim() });
    }
  }

  return {
    lines: lines.length > 0 ? lines : [{ chords: '', lyrics: raw.trim() }],
    formatLabel: 'Formato: cifras acima da letra',
  };
}

export function extractLyricsOnly(lines: ChordLine[]): string {
  return lines
    .map((l) => l.lyrics.trim())
    .filter(Boolean)
    .join(' ');
}

export function extractYouTubeVideoId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}
