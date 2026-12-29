export type Fact = {kind: 'years' | 'goal' | 'shirt' | 'match' | 'first' | 'title' | 'plain'} & Record<string, unknown>
export function readFact(text: string): Fact
export function nameSize(name: string): number
