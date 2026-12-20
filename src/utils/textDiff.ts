// Shared text Comparison and normalization utilities for compare tool

export const shouldConcatWithoutSpace = (word: string) => {
  return /^[.,!?;:)\]}]/.test(word) || word.startsWith("'") || word === "'s";
};

export const appendWord = (existing: string, word: string) => {
  if (!existing) return word;
  if (shouldConcatWithoutSpace(word)) return `${existing}${word}`;
  return `${existing} ${word}`;
};

type TokenType = "unchanged" | "removed" | "added";
export interface LocalToken {
  type: TokenType;
  text: string;
}
