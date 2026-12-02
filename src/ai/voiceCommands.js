const TOKEN_RE = /[\p{L}\p{N}]+/gu;

export function normalizeVoiceText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function stripVoicePunctuation(value) {
  return String(value || "")
    .replace(/\p{P}+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function getTokens(value) {
  const source = String(value || "");
  return [...source.matchAll(TOKEN_RE)].map((match) => ({
    value: normalizeVoiceText(match[0]),
    start: match.index,
  }));
}

function startsWith(tokens, words, offset = 0) {
  return words.every((word, index) => tokens[offset + index]?.value === word);
}

function parseVietnameseNumber(tokens) {
  const words = tokens.map((token) => token.value);
  if (!words.length) return null;
  if (/^\d+$/.test(words[0])) return Number(words[0]);

  const unitValues = {
    khong: 0, mot: 1, nhat: 1, hai: 2, ba: 3, bon: 4, tu: 4,
    nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9,
  };
  if (words[0] === "muoi") {
    return 10 + (unitValues[words[1]] || 0);
  }
  const first = unitValues[words[0]];
  if (first == null) return null;
  if (words[1] !== "muoi") return first;
  return first * 10 + (unitValues[words[2]] || 0);
}

function sliceQuery(source, tokens, startIndex) {
  while (tokens[startIndex] && ["tim", "bai", "hoc", "noi", "dung"].includes(tokens[startIndex].value)) {
    startIndex += 1;
    if (tokens[startIndex]?.value === "hoc" && tokens[startIndex - 1]?.value === "bai") startIndex += 1;
  }
  if (!tokens[startIndex]) return "";
  return source.slice(tokens[startIndex].start).replace(/^[\s,;:!?]+/, "").trim();
}

function parseSearchCommand(source, tokens) {
  const prefixes = [
    ["mo", "thanh", "tim", "kiem"],
    ["mo", "tim", "kiem"],
    ["tim", "kiem"],
    ["giup", "toi", "tim"],
    ["hay", "tim"],
    ["tim"],
  ];
  for (const prefix of prefixes) {
    if (startsWith(tokens, prefix)) {
      return {
        type: "search-open",
        query: sliceQuery(source, tokens, prefix.length),
      };
    }
  }
  return null;
}

function parseSearchSelection(tokens) {
  const words = tokens.map((token) => token.value);
  if (!words.length) return null;
  if (words.includes("dau") && (words.includes("tien") || words.length === 1)) return 1;

  const selectionWords = new Set(["chon", "mo", "lay", "so", "thu", "ket", "qua"]);
  const hasSelectionCue = words.length === 1 || words.some((word) => selectionWords.has(word));
  if (!hasSelectionCue) return null;

  const numberWords = new Set(["khong", "mot", "nhat", "hai", "ba", "bon", "tu", "nam", "lam", "sau", "bay", "tam", "chin", "muoi"]);
  const numberIndex = words.findIndex((word, index) => {
    if (/^\d+$/.test(word)) return true;
    if (!numberWords.has(word)) return false;
    return words.length === 1 || (index > 0 && ["so", "thu", "qua"].includes(words[index - 1]));
  });
  const numberTokens = numberIndex >= 0 ? tokens.slice(numberIndex) : tokens.filter((token) => !selectionWords.has(token.value));
  const parsed = parseVietnameseNumber(numberTokens);
  return Number.isFinite(parsed) ? parsed : null;
}

function hasPhrase(tokens, phrases) {
  return phrases.some((phrase) => {
    const words = phrase.split(" ");
    return tokens.some((_, index) => startsWith(tokens, words, index));
  });
}

export function parseVoiceCommand(transcript, { searchActive = false, readerSpeaking = false } = {}) {
  const source = String(transcript || "").trim();
  const tokens = getTokens(source);
  const words = tokens.map((token) => token.value);
  if (!words.length) return { type: "unknown" };

  if (hasPhrase(tokens, ["tat nghe", "dung nghe", "ngung nghe", "tat micro", "tat mic"])) {
    return { type: "stop-listening" };
  }

  if (readerSpeaking) {
    if (hasPhrase(tokens, ["meo dung doc"])) return { type: "reader-stop-reading" };
    if (hasPhrase(tokens, ["meo tam dung doc"])) return { type: "reader-pause" };
    return { type: "ignore" };
  }

  if (searchActive && hasPhrase(tokens, ["dong tim kiem", "huy tim kiem", "thoat tim kiem"])) {
    return { type: "search-close" };
  }

  const searchCommand = parseSearchCommand(source, tokens);
  if (searchCommand) return searchCommand;

  if (searchActive) {
    const selected = parseSearchSelection(tokens);
    if (selected != null) return { type: "search-select", index: selected - 1 };
    return { type: "search-query", query: source };
  }

  if (hasPhrase(tokens, ["trang tiep", "trang sau", "qua trang", "sang trang", "lat sang phai", "lat phai", "sang phai", "trang ben phai"])) {
    return { type: "reader-next" };
  }
  if (hasPhrase(tokens, ["trang truoc", "trang vua roi", "lui trang", "quay lai trang truoc", "lat sang trai", "lat trai", "sang trai", "trang ben trai"])) {
    return { type: "reader-previous" };
  }

  if (hasPhrase(tokens, ["mo muc luc", "xem muc luc"])) return { type: "reader-open-toc" };
  if (hasPhrase(tokens, ["dong muc luc", "an muc luc"])) return { type: "reader-close-toc" };
  if (hasPhrase(tokens, ["phong to", "tang zoom", "zoom len"])) return { type: "reader-zoom-in" };
  if (hasPhrase(tokens, ["thu nho", "giam zoom", "zoom xuong"])) return { type: "reader-zoom-out" };
  if (hasPhrase(tokens, ["tiep tuc doc", "doc tiep"])) return { type: "reader-resume" };
  if (hasPhrase(tokens, ["tam dung doc", "tam dung"])) return { type: "reader-pause" };
  if (hasPhrase(tokens, ["dung doc", "ngung doc"])) return { type: "reader-stop-reading" };
  if (hasPhrase(tokens, ["doc trang nay", "doc to"])) return { type: "reader-read" };

  const pageIndex = words.indexOf("trang");
  if (pageIndex >= 0) {
    const page = parseVietnameseNumber(tokens.slice(pageIndex + 1));
    if (page > 0) return { type: "reader-goto-page", page };
  }

  return { type: "unknown" };
}
