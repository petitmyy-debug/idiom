import dictionaryData from '../data/idiomDictionary.json';
import type { HanjaChar, Idiom, IdiomType } from '../types/idiom';

export interface DictionaryEntry {
  title: string;
  type: IdiomType;
  hanja?: string;
  characters?: HanjaChar[];
  meaning: string;
}

const DICTIONARY = dictionaryData as DictionaryEntry[];

export function findDictionaryEntry(title: string): DictionaryEntry | undefined {
  const target = title.trim();
  return DICTIONARY.find((e) => e.title === target);
}

function pickRandom<T>(arr: T[], count: number, exclude: (item: T) => boolean): T[] {
  const pool = arr.filter((item) => !exclude(item));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

/** choices 배열에 정답을 무작위 위치로 섞어 넣고 정답 index를 반환한다. */
function shuffleWithAnswer(correct: string, distractors: string[]): { choices: string[]; answer: number } {
  const choices = [...distractors];
  const answerIndex = Math.floor(Math.random() * (choices.length + 1));
  choices.splice(answerIndex, 0, correct);
  return { choices, answer: answerIndex };
}

/**
 * 사전(idiomDictionary.json)에 등록된 항목이라면 뜻/한자를 가져와 예문·설명·퀴즈 4종을
 * 템플릿으로 자동 생성한다. 사전에 없는 제목은 null을 반환한다(직접 입력 폼에서 등록 필요).
 */
export function autoGenerateIdiom(title: string, type: IdiomType): Omit<Idiom, 'id' | 'day'> | null {
  const entry = findDictionaryEntry(title);
  if (!entry || entry.type !== type) return null;

  const { meaning, hanja, characters } = entry;

  const explanation = {
    elementary4: `'${title}'는 '${meaning}'는 뜻이야. 생활 속에서 비슷한 상황을 만나면 이 말을 떠올려 보자.`,
    middle1: `'${title}'${hanja ? `(${hanja})` : ''}는 '${meaning}'는 교훈을 담고 있다. 여러 상황에 빗대어 쓸 수 있는 표현이니 뜻을 정확히 익혀두자.`,
  };

  const example = {
    elementary4: `오늘 겪은 일을 보니 정말 '${title}'라는 말이 딱 맞는 것 같아.`,
    middle1: `이번 경험을 통해 '${title}'라는 말의 의미를 실감할 수 있었다.`,
  };

  // OX: 절반 확률로 참/거짓 문장을 만든다.
  const isTrueStatement = Math.random() < 0.5;
  const otherMeaningEntry = pickRandom(DICTIONARY, 1, (e) => e.title === title)[0];
  const ox = isTrueStatement
    ? {
        statement: `'${title}'는 '${meaning}'는 뜻이다.`,
        answer: true,
        explanation: `'${title}'의 뜻은 '${meaning}'이야.`,
      }
    : {
        statement: `'${title}'는 '${otherMeaningEntry?.meaning ?? '전혀 다른 뜻'}'는 뜻이다.`,
        answer: false,
        explanation: `'${title}'의 진짜 뜻은 '${meaning}'이야.`,
      };

  const meaningDistractors = pickRandom(DICTIONARY, 3, (e) => e.title === title).map((e) => e.meaning);
  const mcShuffled = shuffleWithAnswer(meaning, meaningDistractors);
  const multipleChoice = {
    question: `'${title}'의 뜻으로 가장 알맞은 것은?`,
    choices: mcShuffled.choices,
    answer: mcShuffled.answer,
    explanation: `'${title}'의 뜻은 '${meaning}'이야.`,
  };

  const titleDistractors = pickRandom(DICTIONARY, 3, (e) => e.title === title || e.type !== type).map((e) => e.title);
  const scShuffled = shuffleWithAnswer(title, titleDistractors);
  const situationChoice = {
    question: `'${meaning}'와(과) 같은 뜻을 표현하고 싶을 때 가장 어울리는 말은?`,
    choices: scShuffled.choices,
    answer: scShuffled.answer,
    explanation: `이 뜻은 '${meaning}'이므로 '${title}'가 가장 잘 어울려.`,
  };

  let blank;
  if (type === '사자성어' && hanja && characters && characters.length > 0) {
    const lastChar = characters[characters.length - 1];
    const seenHanja = new Set<string>([lastChar.hanja]);
    const uniqueChars = DICTIONARY.flatMap((e) => e.characters ?? []).filter((c) => {
      if (seenHanja.has(c.hanja)) return false;
      seenHanja.add(c.hanja);
      return true;
    });
    const hanjaDistractors = pickRandom(uniqueChars, 3, () => false).map((c) => c.hanja);
    const blankShuffled = shuffleWithAnswer(lastChar.hanja, hanjaDistractors);
    blank = {
      question: `${hanja.slice(0, -1)}□`,
      choices: blankShuffled.choices,
      answer: blankShuffled.answer,
      explanation: `'${title}(${hanja})'에서 마지막 글자는 '${lastChar.meaning}'을 뜻하는 ${lastChar.hanja}야.`,
    };
  } else {
    const words = title.split(' ');
    const blankIndex = words.length > 1 ? words.length - 1 : 0;
    const correctWord = words[blankIndex];
    const seenWords = new Set<string>([correctWord]);
    const candidateWords = DICTIONARY.filter((e) => e.type === '속담' && e.title !== title)
      .flatMap((e) => e.title.split(' '))
      .filter((w) => {
        if (seenWords.has(w)) return false;
        seenWords.add(w);
        return true;
      });
    const wordDistractors = pickRandom(candidateWords, 3, () => false);
    const blankShuffled = shuffleWithAnswer(correctWord, wordDistractors);
    const questionWords = [...words];
    questionWords[blankIndex] = '＿＿＿';
    blank = {
      question: questionWords.join(' '),
      choices: blankShuffled.choices,
      answer: blankShuffled.answer,
      explanation: `'${title}'에서 빈칸에 들어갈 말은 '${correctWord}'야.`,
    };
  }

  return {
    type,
    title,
    ...(type === '사자성어' ? { hanja, characters } : {}),
    meaning,
    explanation,
    example,
    quiz: { ox, multipleChoice, situationChoice, blank },
  };
}
