const timestampPattern = /^(?:(\d{1,4}):)?([0-5]?\d):([0-5]\d)(?:[.,](\d{1,3}))?$/;

export function parseProductionTime(value) {
  const match = timestampPattern.exec(value.trim());
  if (!match) return null;
  const [, hours = '0', minutes, seconds, part = '0'] = match;
  return (Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)) * 1000 + Number(part.padEnd(3, '0'));
}

export function formatProductionTime(milliseconds, separator = '.') {
  const time = Math.max(0, Math.round(milliseconds));
  const units = [Math.floor(time / 3600000), Math.floor(time / 60000) % 60, Math.floor(time / 1000) % 60];
  return units.map(unit => String(unit).padStart(2, '0')).join(':') + separator + String(time % 1000).padStart(3, '0');
}

export function normalizeCaptions(captions) {
  return Array.isArray(captions) ? captions.filter(cue => cue && typeof cue === 'object').slice(0, 2000).map(cue => ({
    id: crypto.randomUUID(),
    start: typeof cue.start === 'string' ? cue.start.slice(0, 24) : '',
    end: typeof cue.end === 'string' ? cue.end.slice(0, 24) : '',
    text: typeof cue.text === 'string' ? cue.text.slice(0, 2000) : '',
  })) : [];
}

export function buildCaptionFile(captions, format) {
  if (!captions.length) throw new Error('Add at least one caption to export.');
  const isVtt = format === 'vtt';
  const separator = isVtt ? '.' : ',';
  const cues = captions.map((cue, index) => {
    const start = parseProductionTime(cue.start);
    const end = parseProductionTime(cue.end);
    if (start === null || end === null || end <= start || !cue.text.trim()) {
      throw new Error('Caption ' + (index + 1) + ' needs text and an end time after its start time.');
    }
    const text = cue.text.split(/\r?\n/).filter(line => line.trim()).join('\n')
      .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    return {start, end, text};
  }).sort((a, b) => a.start - b.start);

  const body = cues.map(({start, end, text}, index) => {
    const timing = formatProductionTime(start, separator) + ' --> ' + formatProductionTime(end, separator);
    return (isVtt ? '' : (index + 1) + '\n') + timing + '\n' + text;
  }).join('\n\n');
  return (isVtt ? 'WEBVTT\n\n' : '') + body + '\n';
}

