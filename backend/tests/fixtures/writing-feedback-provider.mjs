export const visualPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf2kAAAAASUVORK5CYII=', 'base64');
export const sampleSentences = [
  'Bus journeys rose in both districts during the period.',
  'A bus lane would cut travel times for local residents.',
];
export const longAnswer = task => Array.from({ length: 30 }, () => sampleSentences[task - 1]).join(' ');

export function writingOutput(payload, overrides = {}) {
  const input = JSON.parse(payload.contents[0].parts[0].text);
  const codes = payload.generationConfig.responseJsonSchema.properties.criteria.required;
  const scores = input.task === 1 ? [6, 6, 6, 7] : [6, 6, 7, 8];
  return {
    relevance: 'ON_TOPIC',
    criteria: Object.fromEntries(codes.map((code, index) => [code, {
      score: scores[index], comment: 'Bổ sung một chi tiết cụ thể để làm rõ ý.', quotes: [input.answer.split(/[.!?]/)[0]],
    }])),
    nextSteps: ['Soát lại cách triển khai và dẫn chứng.'],
    ...overrides,
  };
}

export const geminiResponse = output => Response.json({ candidates: [{ finishReason: 'STOP',
  content: { parts: [{ text: JSON.stringify(output) }] } }],
  usageMetadata: { promptTokenCount: 200, candidatesTokenCount: 100, totalTokenCount: 300 },
});
