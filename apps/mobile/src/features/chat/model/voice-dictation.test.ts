import { describe, expect, it } from "vitest";
import {
  applyDictationResult,
  applyWholeTurnDictation,
  emptyDictationTranscript,
  keepInterimDictation,
  spokenText,
} from "./voice-dictation";

const partial = (text: string) => ({ isFinal: false, text });
const final = (text: string) => ({ isFinal: true, text });

function hear(results: { isFinal: boolean; text: string }[]) {
  return results.reduce(applyDictationResult, emptyDictationTranscript);
}

describe("applyDictationResult", () => {
  it("keeps every finished segment", () => {
    const transcript = hear([partial("halo"), final("halo semua"), partial("apa"), final("apa kabar")]);
    expect(spokenText(transcript)).toBe("halo semua apa kabar");
  });

  it("keeps the words of a segment that ends with an empty final result", () => {
    const transcript = hear([partial("tolong buatkan"), final(""), partial("rencana rilis")]);
    expect(spokenText(transcript)).toBe("tolong buatkan rencana rilis");
  });

  it("adds nothing for an empty final result with no words shown", () => {
    expect(hear([final("")])).toEqual(emptyDictationTranscript);
  });
});

describe("keepInterimDictation", () => {
  it("makes the words shown final when a segment has no match", () => {
    const transcript = keepInterimDictation(hear([final("pertama"), partial("kedua")]));
    expect(transcript).toEqual({ committed: ["pertama", "kedua"], interim: "" });
    expect(spokenText(applyDictationResult(transcript, partial("ketiga")))).toBe("pertama kedua ketiga");
  });

  it("changes nothing when no words are shown", () => {
    const transcript = hear([final("pertama")]);
    expect(keepInterimDictation(transcript)).toBe(transcript);
  });
});

describe("applyWholeTurnDictation", () => {
  it("replaces the segment texts with the text of the whole turn", () => {
    const segments = hear([final("tolong buat kan"), final("rencana rilis jumat")]);
    const transcript = applyWholeTurnDictation(segments, " Tolong buatkan rencana rilis Jumat. ");
    expect(transcript).toEqual({ committed: ["Tolong buatkan rencana rilis Jumat."], interim: "" });
  });

  it("keeps the segment texts when the whole turn has no text", () => {
    const segments = hear([final("pertama"), final("kedua")]);
    expect(applyWholeTurnDictation(segments, "  ")).toBe(segments);
  });
});
