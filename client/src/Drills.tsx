import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Volume2, Bookmark, ArrowRight } from "lucide-react";
import tamil from "../../server/seed/tamil.json";
import malayalam from "../../server/seed/malayalam.json";
import hindi from "../../server/seed/hindi.json";
import spanish from "../../server/seed/spanish.json";
import french from "../../server/seed/french.json";
const languages = [tamil, malayalam, hindi, spanish, french];
const modes = {
  quiz: "Translate",
  listen: "Listen",
  review: "Review",
  book: "Wordbook",
};
type RecordCard = { saved?: boolean; level?: number; due?: number };
type History = Record<string, RecordCard>;
const key = "ll.studio.v1";
function shuffle<T>(items: T[]) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function stop() {
  window.speechSynthesis?.cancel();
}
export default function Drills() {
  const [params, set] = useSearchParams();
  const lang =
    languages.find((c) => c.language === params.get("lang")) || tamil;
  const mode = params.get("mode") || "quiz";
  return (
    <Practice
      key={lang.code + mode}
      lang={lang}
      mode={mode}
      change={(language, mode) => set({ lang: language, mode })}
    />
  );
}
function Practice({
  lang,
  mode,
  change,
}: {
  lang: typeof tamil;
  mode: string;
  change: (l: string, m: string) => void;
}) {
  const [local, setLocal] = useState(true);
  const [history, update] = useState<History>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch {
      return {};
    }
  });
  const [topic, filter] = useState("All topics"),
    [query, search] = useState(""),
    [saved, onlySaved] = useState(false);
  const [msg, note] = useState(""),
    [slow, speed] = useState(false);
  useEffect(() => () => stop(), []);
  const all = lang.units.flatMap((u) =>
    u.words.map(([word, hint, meaning]) => ({
      id: lang.code + "-" + word + "-" + meaning,
      word,
      hint,
      meaning,
      unit: u.title,
    })),
  );
  type Card = (typeof all)[number];
  const pool = all.filter((c) => topic === "All topics" || c.unit === topic);
  const due = pool.filter(
    (c) => (history[c.id]?.due ?? Infinity) <= Date.now(),
  );
  const stars = pool.filter((c) => history[c.id]?.saved);
  const visible = (saved ? stars : pool).filter((c) =>
    [c.word, c.hint, c.meaning]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function save(id: string, data: RecordCard) {
    const next = { ...history, [id]: { ...history[id], ...data } };
    update(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setLocal(false);
    }
  }
  function speak(c: Card) {
    note("");
    if (!window.speechSynthesis) {
      note("Audio unavailable. Use Show text or Translate.");
      return;
    }
    stop();
    const u = new SpeechSynthesisUtterance(c.word);
    u.lang = lang.code;
    u.rate = slow ? 0.58 : 0.9;
    u.onerror = (e) => {
      if (!["interrupted", "canceled"].includes(e.error))
        note(
          "Voice unavailable. Try Translate or install a " +
            lang.language +
            " voice.",
        );
    };
    speechSynthesis.speak(u);
  }
  function controls(c: Card) {
    const on = !!history[c.id]?.saved;
    return (
      <div className="actions">
        <button
          aria-label={"Listen to " + (mode === "listen" ? "prompt" : c.word)}
          onClick={() => speak(c)}
        >
          <Volume2 size={19} /> Play
        </button>
        <button
          aria-label={on ? "Remove bookmark" : "Bookmark word"}
          aria-pressed={on}
          onClick={() => save(c.id, { saved: !on })}
        >
          <Bookmark size={18} fill={on ? "currentColor" : "none"} />
        </button>
      </div>
    );
  }
  const [round, start] = useState<{ card: Card; options: string[] }[]>([]);
  const [idx, step] = useState(0),
    [answers, log] = useState<string[]>([]),
    [shown, reveal] = useState(false);
  function begin(cards: Card[]) {
    stop();
    note("");
    step(0);
    log([]);
    reveal(false);
    start(
      shuffle(cards)
        .slice(0, 5)
        .map((card) => ({
          card,
          options: shuffle([
            card.meaning,
            ...shuffle(
              [...new Set(all.map((c) => c.meaning))].filter(
                (m) => m !== card.meaning,
              ),
            ).slice(0, 3),
          ]),
        })),
    );
  }
  const { card, options } = round[idx] || {};
  const answer = answers[idx];
  const missed = round
    .filter((q, i) => q.card.meaning !== answers[i])
    .map((q) => q.card);
  function check(a: string) {
    if (answer) return;
    const level =
      a === card.meaning ? Math.min(5, (history[card.id]?.level || 0) + 1) : 0;
    save(card.id, {
      level,
      due: Date.now() + [0, 1, 3, 7, 14, 30][level] * 86400000,
    });
    log([...answers, a]);
  }
  const deck = mode === "review" ? due : mode === "book" ? visible : pool;
  return (
    <main className="ll lab">
      <div className="row">
        <h1>Practice studio</h1>
        <select
          aria-label="Language"
          value={lang.language}
          onChange={(e) => change(e.target.value, mode)}
        >
          {languages.map((l) => (
            <option key={l.code}>{l.language}</option>
          ))}
        </select>
      </div>
      <div className="tabs">
        {Object.entries(modes).map(([m, title]) => (
          <button
            key={m}
            aria-pressed={mode === m}
            onClick={() => change(lang.language, m)}
          >
            {title}
            {m === "review" ? " · " + due.length : ""}
          </button>
        ))}
      </div>
      <div className="row">
        <select
          aria-label="Topic"
          value={topic}
          onChange={(e) => {
            filter(e.target.value);
            begin([]);
          }}
        >
          {["All topics", ...lang.units.map((u) => u.title)].map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={slow} onChange={() => speed(!slow)} />{" "}
          Slow audio
        </label>
      </div>
      {msg && <p role="status">{msg}</p>}
      {round.length === 0 ? (
        mode === "book" ? (
          <>
            <div className="row">
              <input
                type="search"
                placeholder="Search words or meanings"
                aria-label="Search words"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <button aria-pressed={saved} onClick={() => onlySaved(!saved)}>
                Saved · {stars.length}
              </button>
              <button
                className="go"
                disabled={!deck.length}
                onClick={() => begin(deck)}
              >
                Quiz these words
              </button>
            </div>
            {!visible.length && (
              <p>No matching words. Clear the search or save a word first.</p>
            )}
            {visible.map((c) => (
              <article key={c.id} className="entry">
                <div>
                  <strong lang={lang.code}>{c.word}</strong>
                  <small>
                    {c.hint && c.hint + " · "}
                    {c.meaning}
                  </small>
                </div>
                {controls(c)}
              </article>
            ))}
          </>
        ) : (
          <section className="session">
            <div className="overline">
              {lang.language} · {topic}
            </div>
            <h2>
              {mode === "listen"
                ? "Listen and choose the meaning"
                : mode === "review"
                  ? due.length + " words due for review"
                  : "Choose the English meaning"}
            </h2>
            <p>
              {mode === "review"
                ? "Missed words return immediately. Correct answers come back after 1, 3, 7, 14 and 30 days."
                : pool.length +
                  " words available. Each round takes five questions."}
            </p>
            {deck.length ? (
              <button className="go" onClick={() => begin(deck)}>
                Start round <ArrowRight size={18} />
              </button>
            ) : (
              <button
                className="go"
                onClick={() => change(lang.language, "quiz")}
              >
                Practise new words
              </button>
            )}
          </section>
        )
      ) : !card ? (
        <section className="session">
          <div className="overline">Round complete</div>
          <h2>
            {round.length - missed.length} / {round.length} correct
          </h2>
          {missed.map((c) => (
            <p key={c.id}>
              {c.word} — {c.meaning}
            </p>
          ))}
          <div className="actions">
            {missed.length > 0 && (
              <button className="go" onClick={() => begin(missed)}>
                Retry missed words
              </button>
            )}
            <button onClick={() => begin([])}>Finish</button>
          </div>
        </section>
      ) : (
        <section className="session">
          <div className="overline">
            {card.unit} · {idx + 1} of {round.length}
          </div>
          <progress value={answers.length} max={round.length} />
          {mode !== "listen" || shown || answer ? (
            <>
              <h2 lang={lang.code}>{card.word}</h2>
              <p>{card.hint}</p>
            </>
          ) : (
            <p>
              <button onClick={() => reveal(true)}>Show text</button>
            </p>
          )}
          {controls(card)}
          <div className="options">
            {options.map((a) => (
              <button
                key={a}
                disabled={!!answer}
                className={
                  answer
                    ? a === card.meaning
                      ? "right"
                      : a === answer
                        ? "wrong"
                        : ""
                    : ""
                }
                onClick={() => check(a)}
              >
                {a}
              </button>
            ))}
          </div>
          <div role="status">
            {answer && (
              <p>
                {answer === card.meaning
                  ? "Correct!"
                  : "Answer: " + card.meaning}
              </p>
            )}
          </div>
          {answer && (
            <button
              className="go"
              onClick={() => {
                stop();
                note("");
                reveal(false);
                step(idx + 1);
              }}
            >
              {idx + 1 === round.length ? "See results" : "Next word"}{" "}
              <ArrowRight size={18} />
            </button>
          )}
        </section>
      )}
      <p className="device">
        {local
          ? "Bookmarks and reviews stay in this browser, separate from course XP."
          : "Browser storage unavailable. Progress only lasts for this session."}
      </p>
    </main>
  );
}
