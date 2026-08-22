export type Subtopic = { id: string; title: string };

export type Chapter = {
  id: string;
  number: string | null;
  title: string;
  subtopics: Subtopic[];
};

export type TopicNode = {
  id: string;
  title: string;
  chapterId: string;
  chapterTitle: string;
  /** true when this node is the chapter itself (no subsections) */
  isChapter: boolean;
  manual?: boolean | undefined;
};

export type Chunk = {
  id: string;
  bookId: string;
  text: string;
  page: number;
  kind: "page" | "slide";
  offset: number;
  chapterTitle: string | null;
  topicId: string | null;
  topicTitle: string | null;
  embedding?: number[] | undefined;
};

export type Book = {
  id: string;
  title: string;
  fileType: string;
  fileName: string;
  pageCount: number;
  hasIndex: boolean;
  chapters: Chapter[];
  chunks: Chunk[];
};

export type Difficulty = "easy" | "medium" | "difficult";

export type QuestionType =
  | "conceptual"
  | "application"
  | "scenario"
  | "aptitude"
  | "analytical"
  | "mcq";

export type Question = {
  id: string;
  prompt: string;
  type: QuestionType;
  difficulty: Difficulty;
  topicId: string;
  topicTitle: string;
  chapterTitle: string;
  options?: string[] | undefined;
  maxScore: number;
  expectedConcepts: string[];
  context: string;
};

export type QuestionResult = {
  id: string;
  score: number;
  maxScore: number;
  verdict: "strong" | "partial" | "weak";
  whyLost: string;
  correctIdea: string;
};

export type Evaluation = {
  overall: number;
  summary: string;
  results: QuestionResult[];
  topicScores: { topicId: string; topicTitle: string; percent: number }[];
  difficultyScores: { difficulty: Difficulty; percent: number }[];
  understoodWell: string[];
  revisit: string[];
  recommendations: string[];
  weakTopicIds: string[];
};

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
  topicId: string;
  sources?: { page: number; kind: string; chapterTitle: string | null }[] | undefined;
};
