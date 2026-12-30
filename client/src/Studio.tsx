import { Link, useOutletContext } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Headphones,
  Bookmark,
  RefreshCw,
  Stars,
} from "lucide-react";

export const courses = [
  ["Tamil", "அ", "வணக்கம்", "#ffe3cc"],
  ["Malayalam", "മ", "നമസ്കാരം", "#c9efe2"],
  ["Hindi", "अ", "नमस्ते", "#ffdfeb"],
  ["Spanish", "Ñ", "Hola", "#ffeaa9"],
  ["French", "Ç", "Bonjour", "#dfdcff"],
];

export function Home() {
  const { user } = useOutletContext<any>();
  return (
    <main className="ll">
      <section className="dusk">
        <div className="overline">
          <Stars size={16} /> LinguaLeap Studio
        </div>
        <h1>
          Find your voice.
          <br />
          <em>Open your world.</em>
        </h1>
        <p>
          Practise real phrases in five languages, one short lesson at a time.
        </p>
        <div className="actions">
          <Link className="go" to={user ? "/learn" : "/signup"}>
            {user ? "Continue learning" : "Start learning"}{" "}
            <ArrowRight size={19} />
          </Link>
          <Link to="/studio">
            <Headphones size={18} /> Try a free drill
          </Link>
        </div>
      </section>
      <section>
        <div className="row">
          <h2>Pick a language</h2>
          <Link to="/courses">
            All courses <ArrowRight size={16} />
          </Link>
        </div>
        <div className="picks">
          {courses.map(([name, letter, hello, color]) => (
            <Link
              key={name}
              to={"/studio?lang=" + name}
              style={{ background: color }}
            >
              <span>
                <b>{letter}</b>
                <ArrowUpRight size={19} />
              </span>
              <strong>{name}</strong>
              <small>{hello}</small>
            </Link>
          ))}
        </div>
      </section>
      <section>
        <div className="row">
          <h2>Practice studio</h2>
        </div>
        <div className="tools">
          {[
            [Headphones, "Listen & choose", "Recognise words by ear", "listen"],
            [
              RefreshCw,
              "Smart review",
              "Revisit words when they’re due",
              "review",
            ],
            [Bookmark, "Wordbook", "Search and save useful phrases", "book"],
          ].map(([Icon, label, copy, mode]: any) => (
            <Link key={mode} to={"/studio?mode=" + mode}>
              <Icon />
              <div>
                <strong>{label}</strong>
                <small>{copy}</small>
              </div>
              <ArrowRight size={17} />
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
