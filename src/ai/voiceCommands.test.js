import test from "node:test";
import assert from "node:assert/strict";
import { parseVoiceCommand, normalizeVoiceText, stripVoicePunctuation } from "./voiceCommands.js";

test("normalizes Vietnamese accents and đ for intent matching", () => {
  assert.equal(normalizeVoiceText("Mở thanh tìm kiếm"), "mo thanh tim kiem");
  assert.equal(stripVoicePunctuation("Viết giúp tôi, bài Toán nhé."), "Viết giúp tôi bài Toán nhé");
});

test("parses search requests while preserving the original query text", () => {
  assert.deepEqual(parseVoiceCommand("Mở thanh tìm kiếm, tìm Phép nhân"), {
    type: "search-open",
    query: "Phép nhân",
  });
  assert.deepEqual(parseVoiceCommand("Tìm bài Phép nhân lớp 3"), {
    type: "search-open",
    query: "Phép nhân lớp 3",
  });
  assert.deepEqual(parseVoiceCommand("Mở thanh tìm kiếm"), {
    type: "search-open",
    query: "",
  });
});

test("parses numbered and ordinal spoken search selections only in search mode", () => {
  assert.deepEqual(parseVoiceCommand("chọn số 2", { searchActive: true }), {
    type: "search-select",
    index: 1,
  });
  assert.deepEqual(parseVoiceCommand("thứ nhất", { searchActive: true }), {
    type: "search-select",
    index: 0,
  });
  assert.deepEqual(parseVoiceCommand("số một", { searchActive: true }), {
    type: "search-select",
    index: 0,
  });
  assert.deepEqual(parseVoiceCommand("mở kết quả số 1", { searchActive: true }), {
    type: "search-select",
    index: 0,
  });
  assert.deepEqual(parseVoiceCommand("số 0", { searchActive: true }), {
    type: "search-select",
    index: -1,
  });
  assert.deepEqual(parseVoiceCommand("phép nhân", { searchActive: true }), {
    type: "search-query",
    query: "phép nhân",
  });
  assert.equal(parseVoiceCommand("số 1").type, "unknown");
});

test("parses reader page navigation and Vietnamese page numbers", () => {
  assert.deepEqual(parseVoiceCommand("lật sang phải"), { type: "reader-next" });
  assert.deepEqual(parseVoiceCommand("trang trước"), { type: "reader-previous" });
  assert.deepEqual(parseVoiceCommand("đến trang 15"), { type: "reader-goto-page", page: 15 });
  assert.deepEqual(parseVoiceCommand("đến trang mười lăm"), { type: "reader-goto-page", page: 15 });
  assert.deepEqual(parseVoiceCommand("phóng to"), { type: "reader-zoom-in" });
  assert.deepEqual(parseVoiceCommand("mở mục lục"), { type: "reader-open-toc" });
  assert.deepEqual(parseVoiceCommand("tạm dừng đọc"), { type: "reader-pause" });
  assert.deepEqual(parseVoiceCommand("đọc trang này"), { type: "reader-read" });
});

test("parses voice stop and search cancellation", () => {
  assert.deepEqual(parseVoiceCommand("tắt mic"), { type: "stop-listening" });
  assert.deepEqual(parseVoiceCommand("đóng tìm kiếm", { searchActive: true }), { type: "search-close" });
  assert.deepEqual(parseVoiceCommand("mèo dừng đọc", { readerSpeaking: true }), { type: "reader-stop-reading" });
  assert.deepEqual(parseVoiceCommand("trang tiếp theo", { readerSpeaking: true }), { type: "ignore" });
});
