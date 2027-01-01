import type { Decision } from "./ideas";
const events: Record<string, [string, string, string, string]> = {
  Web: [
    "スマホで文字が小さいんです。どうしましょう？",
    "画面幅に合わせて配置を変える",
    "PC用の画面を縮小する",
    "画面幅に応じて段組みを変えると、文字の大きさを保てます。",
  ],
  運用: [
    "バックアップを取りました。次は何をしますか？",
    "復元できるか別の環境で試す",
    "ファイル名だけ確認する",
    "復元テストをして初めて、障害時に戻せるか分かります。",
  ],
  データベース: [
    "同姓同名のお客さんを見分けるには？",
    "固有の会員番号を使う",
    "名前の先頭にふりがなを付ける",
    "一意のIDなら名前が同じでも別々の会員として扱えます。",
  ],
  ネットワーク: [
    "同じ動画を遠くの利用者に届けるには？",
    "近くの配信拠点にコピーを置く",
    "毎回本社から送る",
    "CDNは利用者に近い拠点から配信し、通信の遅れを減らします。",
  ],
};
export function conversation() {
  const panel = document.createElement("dialog");
  panel.id = "talk";
  panel.setAttribute("aria-labelledby", "speaker");
  document.body.append(panel);
  function action(text: string, run: () => void) {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = () => {
      if (panel.open && b.isConnected) run();
    };
    panel.append(b);
    return b;
  }
  function open(
    name: string,
    detail: string,
    skill: string,
    week: number,
    desk: () => void,
    assign?: () => void,
    consult?: {
      prompt: string;
      choices: readonly string[];
      answer: (i: number) => void;
    },
    idea?: { prompt: string; choose: (mode: Decision["mode"]) => string },
  ) {
    if (panel.open) return;
    panel.replaceChildren();
    const heading = document.createElement("h2");
    heading.id = "speaker";
    heading.textContent = name;
    const bio = document.createElement("div");
    bio.textContent = detail;
    const speech = document.createElement("p");
    panel.append(heading, bio, speech);
    if (idea) {
      speech.textContent = idea.prompt;
      for (const mode of ["試作", "勉強会"] as const) {
        action(
          mode === "試作" ? "本人が試作・経験 +2" : "勉強会・全員に経験 +1",
          () => {
            panel.querySelectorAll("button").forEach((b) => b.remove());
            bio.hidden = true;
            speech.textContent = idea.choose(mode);
            finish();
            panel.querySelector("button")?.focus();
          },
        );
      }
    } else if (consult) {
      speech.textContent = consult.prompt;
      consult.choices.forEach((choice, i) =>
        action(choice, () => {
          panel.close();
          consult.answer(i);
        }),
      );
    } else {
      const [prompt, right, wrong, why] = events[skill];
      speech.textContent = prompt;
      const choices = week % 2 ? [wrong, right] : [right, wrong];
      choices.forEach((choice) =>
        action(choice, () => {
          panel.querySelectorAll("button").forEach((b) => b.remove());
          speech.textContent =
            (choice === right ? "正解です！ " : "惜しいです。 ") + why;
          finish();
          panel.querySelector("button")?.focus();
        }),
      );
    }
    function finish() {
      if (assign)
        action("この社員に任せる", () => {
          panel.close();
          assign();
        });
      if (!consult)
        action("机を確認", () => {
          panel.close();
          desk();
        }).className = "deskAction";
      action("閉じる", () => panel.close());
    }
    finish();
    panel.showModal();
  }
  return { open, remove: () => panel.remove() };
}
