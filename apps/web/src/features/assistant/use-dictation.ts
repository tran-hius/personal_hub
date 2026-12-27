import { useEffect, useRef, useState } from 'react';

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
/** Phần cần dùng của Web Speech API. TypeScript chưa có sẵn kiểu này. */
type Recognition = {
  lang: string;
  continuous: boolean;
  onresult:
    ((event: { resultIndex: number; results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechWindow = {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const recognizerOf = () => {
  const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as SpeechWindow;
  return SpeechRecognition ?? webkitSpeechRecognition;
};
/** Máy có tiếng Việt trong danh sách ngôn ngữ thì nghe tiếng Việt, dù giao diện trình duyệt là tiếng Anh. */
const languageOf = () =>
  navigator.languages.find((language) => language.startsWith('vi')) ?? navigator.language;

const PROBLEMS: Record<string, string> = {
  'not-allowed': 'Allow the microphone for this site to dictate.',
  'audio-capture': "Can't find a microphone.",
  network: "The browser's speech service can't be reached.",
};

/** Nói thay cho gõ. Chính trình duyệt nghe và chuyển thành chữ, trang này không nhận âm thanh. */
export function useDictation(onText: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const current = useRef<Recognition | null>(null);
  const latest = useRef(onText);
  useEffect(() => {
    latest.current = onText;
  });
  const cancel = () => {
    current.current?.abort();
    current.current = null;
    setIsListening(false);
  };
  useEffect(() => cancel, []);

  const start = (Recognizer: new () => Recognition) => {
    const recognition = new Recognizer();
    recognition.lang = languageOf();
    recognition.continuous = true;
    recognition.onresult = ({ resultIndex, results }) => {
      if (current.current !== recognition) return;
      const fresh = Array.from(results).slice(resultIndex);
      const text = fresh.map((result) => (result.isFinal ? result[0].transcript : '')).join('');
      if (text.trim() !== '') latest.current(text.trim());
    };
    recognition.onerror = ({ error }) => {
      setProblem(PROBLEMS[error] ?? null);
    };
    recognition.onend = () => {
      if (current.current !== recognition) return;
      current.current = null;
      setIsListening(false);
    };
    current.current = recognition;
    setProblem(null);
    setIsListening(true);
    recognition.start();
  };
  const toggle = () => {
    const Recognizer = recognizerOf();
    // Dừng êm, để câu vừa nói xong vẫn kịp thành chữ.
    if (isListening) current.current?.stop();
    else if (Recognizer) start(Recognizer);
  };
  return { isSupported: recognizerOf() !== undefined, isListening, problem, toggle, cancel };
}
