import React, { useEffect, useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { homeHref, homeLabel, siteOrigin } from '../native/gamesApp';
import { themeInfo, fontsHref } from './season';
import ThemeSky from './ThemeSky';
import { ANSWER_STYLE } from './games/quizLook';
import {
  dailyQuestions, dayKey, liveStreak, loadDaily, newPassGame, passAnswer, passNext, passStandings, passWhoseTurn, recordDaily, saveDaily, shareLine,
} from './solo';
import { cleanQuestion, encodePack, loadDraft, PACK_MAX, packFromLink, saveDraft } from './pack';
import './party.css';
import './solo.css';

const useThemeFonts = (title) => {
  useEffect(() => {
    document.title = title;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = fontsHref();
    document.head.appendChild(link);
    return () => link.remove();
  }, [title]);
};

/** Shares text (phone share sheet) or copies it. Resolves a short note for the screen. */
export async function shareText(text) {
  try {
    if (navigator.share) { await navigator.share({ text }); return ''; }
    await navigator.clipboard.writeText(text);
    return 'Copied. Paste it in your group chat.';
  } catch (error) {
    return error?.name === 'AbortError' ? '' : 'Could not share from here.';
  }
}

const Shell = ({ kicker, title, children }) => (
  <div className="lcp lch wg-solo">
    <ThemeSky />
    <a className="lch-back" href={homeHref()}>← {homeLabel()}</a>
    <p className="lch-kicker">{kicker}</p>
    <h1 className="lc-title">{title}</h1>
    {children}
  </div>
);

const Answers = ({ q, picked, onPick }) => (
  <div className="lcp-quiz-answers">
    {q.answers.map((text, i) => {
      const state = picked == null ? '' : i === q.correct ? ' is-right' : i === picked ? ' is-wrong' : ' is-dim';
      return (
        <button type="button" key={i} className={`lcp-quiz-answer${state}`} style={{ background: ANSWER_STYLE[i].color }} disabled={picked != null} onClick={() => onPick(i)}>
          <span className="lcp-quiz-icon">{ANSWER_STYLE[i].icon}</span>
          <span>{text}</span>
        </button>
      );
    })}
  </div>
);

/** hood-league.com/daily: five questions a day, the same for everyone, with a streak. Plays alone. */
export function DailyQuiz() {
  useThemeFonts('Daily 5 | Weltzcraft Games');
  const key = dayKey();
  const questions = useMemo(() => dailyQuestions(key), [key]);
  const [saved, setSaved] = useState(loadDaily);
  const done = saved.days[key];
  const [index, setIndex] = useState(0);
  const [marks, setMarks] = useState([]);
  const [picked, setPicked] = useState(null);
  const [note, setNote] = useState('');

  const pick = (i) => {
    if (picked != null) return;
    setPicked(i);
    setMarks((m) => m.concat(i === questions[index].correct));
  };
  const next = () => {
    if (index + 1 >= questions.length) {
      const after = recordDaily(saved, key, marks);
      saveDaily(after);
      setSaved(after);
      return;
    }
    setIndex(index + 1);
    setPicked(null);
  };

  if (done) {
    const streak = liveStreak(saved, key);
    const right = done.filter(Boolean).length;
    return (
      <Shell kicker={`Daily 5 · ${themeInfo().party}`} title={right === done.length ? 'Perfect day!' : `${right} of ${done.length} today`}>
        <p className="wg-squares">{done.map((m, i) => <span key={i}>{m ? '🟩' : '🟥'}</span>)}</p>
        <div className="wg-stats">
          <span><b>{streak}</b> day streak</span>
          <span><b>{saved.best || streak}</b> best</span>
        </div>
        <p className="lch-sub">New questions at midnight. Come back tomorrow to keep your streak.</p>
        <div className="wg-actions">
          <button type="button" className="lc-btn lc-btn-big" onClick={async () => setNote(await shareText(shareLine(key, done, streak)))}>📣 Share my score</button>
          <a className="lc-btn" href="/pass-play">📱 Play with friends on this phone</a>
          <a className="lc-btn" href="/party?game=quiz">📺 Host a quiz on the TV</a>
        </div>
        {note && <p className="lch-sub">{note}</p>}
      </Shell>
    );
  }

  const q = questions[index];
  return (
    <Shell kicker={`Daily 5 · question ${index + 1} of ${questions.length}`} title={q.text}>
      <Answers q={q} picked={picked} onPick={pick} />
      {picked != null && (
        <div className="wg-actions">
          <p className="lcp-big">{picked === q.correct ? '✅ Correct!' : `❌ It was “${q.answers[q.correct]}”`}</p>
          <button type="button" className="lc-btn lc-btn-big" onClick={next}>{index + 1 >= questions.length ? 'See my score' : 'Next question'}</button>
        </div>
      )}
      <p className="lch-sub">🔥 Streak: {liveStreak(saved, key)} {liveStreak(saved, key) === 1 ? 'day' : 'days'}</p>
    </Shell>
  );
}

/** hood-league.com/pass-play: 2 to 8 people share one phone, no TV. Each gets their own question in turn. */
export function PassPlay() {
  useThemeFonts('Pass the phone | Weltzcraft Games');
  const pack = useMemo(() => packFromLink(), []);
  const [names, setNames] = useState(['', '']);
  const [rounds, setRounds] = useState(3);
  const [game, setGame] = useState(null);
  const [handed, setHanded] = useState(false);
  const [note, setNote] = useState('');

  if (!game) {
    const ready = names.filter((n) => n.trim()).length >= 2;
    return (
      <Shell kicker="One phone · no TV" title="Pass the phone">
        <p className="lch-sub">Everyone takes turns on this phone. Each player gets their own question, and the most right answers wins.{pack ? ` Your questions (“${pack.title}”) are mixed in.` : ''}</p>
        <div className="wg-names">
          {names.map((n, i) => (
            <input key={i} value={n} placeholder={`Player ${i + 1}`} maxLength={14} onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />
          ))}
          {names.length < 8 && <button type="button" className="lcp-link" onClick={() => setNames(names.concat(''))}>+ Add a player</button>}
        </div>
        <label className="wg-rounds">Questions each
          <select value={rounds} onChange={(e) => setRounds(Number(e.target.value))}>
            {[2, 3, 5].map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <div className="wg-actions">
          <button type="button" className="lc-btn lc-btn-big" disabled={!ready} onClick={() => { setGame(newPassGame(names, { rounds, pack })); setHanded(false); }}>Start</button>
          <a className="lcp-link" href="/my-questions">✏️ Make your own questions</a>
        </div>
      </Shell>
    );
  }

  if (game.done) {
    const rows = passStandings(game);
    const text = `${rows[0].name} won Pass the Phone on Weltzcraft Games (${rows.map((r) => `${r.name} ${r.score}`).join(', ')}). Play: https://hood-league.com/pass-play`;
    return (
      <Shell kicker="Pass the phone" title={`${rows[0].name} wins!`}>
        <ol className="wg-standings">
          {rows.map((r) => <li key={r.name}><span>{r.rank === 1 ? '🏆' : `${r.rank}.`} {r.name}</span><b>{r.score}</b></li>)}
        </ol>
        <div className="wg-actions">
          <button type="button" className="lc-btn lc-btn-big" onClick={() => { setGame(newPassGame(game.players, { rounds, pack })); setHanded(false); }}>Play again</button>
          <button type="button" className="lc-btn" onClick={async () => setNote(await shareText(text))}>📣 Share the result</button>
          <button type="button" className="lcp-link" onClick={() => setGame(null)}>Change players</button>
        </div>
        {note && <p className="lch-sub">{note}</p>}
      </Shell>
    );
  }

  const who = passWhoseTurn(game);
  if (!handed) {
    return (
      <Shell kicker={`Question ${game.turn + 1} of ${game.questions.length}`} title={`Pass to ${who}`}>
        <p className="lch-sub">No peeking, everyone else.</p>
        <button type="button" className="lc-btn lc-btn-big" onClick={() => setHanded(true)}>I'm {who}, show my question</button>
      </Shell>
    );
  }
  const q = game.questions[game.turn];
  return (
    <Shell kicker={`${who} · question ${game.turn + 1} of ${game.questions.length}${q.custom ? ' · ✏️ yours' : ''}`} title={q.text}>
      <Answers q={q} picked={game.picked} onPick={(i) => setGame(passAnswer(game, i))} />
      {game.picked != null && (
        <div className="wg-actions">
          <p className="lcp-big">{game.picked === q.correct ? '✅ Correct!' : `❌ It was “${q.answers[q.correct]}”`}</p>
          <button type="button" className="lc-btn lc-btn-big" onClick={() => { setGame(passNext(game)); setHanded(false); }}>
            {game.turn + 1 >= game.questions.length ? 'See who won' : 'Next player'}
          </button>
        </div>
      )}
    </Shell>
  );
}

const blank = () => ({ text: '', right: '', wrong: ['', '', ''] });

function Qr({ text }) {
  const svg = useMemo(() => {
    try {
      const qr = qrcode(0, 'L');
      qr.addData(text);
      qr.make();
      return qr.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
    } catch (error) {
      return ''; // Too many questions for one code: the link still works.
    }
  }, [text]);
  if (!svg) return <p className="lch-sub">That's too many questions for a scan code. Send the link to the TV instead.</p>;
  return <div className="wg-qr" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** hood-league.com/my-questions: type your own questions; they travel in the game link, nothing is saved online. */
export function MyQuestions() {
  useThemeFonts('Make your own questions | Weltzcraft Games');
  const [draft, setDraft] = useState(() => loadDraft() || { title: '', items: [blank(), blank(), blank()] });
  const [note, setNote] = useState('');
  useEffect(() => { saveDraft(draft); }, [draft]);

  const items = draft.items;
  const set = (i, patch) => setDraft({ ...draft, items: items.map((q, j) => (j === i ? { ...q, ...patch } : q)) });
  const good = items.map(cleanQuestion).filter(Boolean);
  const value = good.length ? encodePack({ title: draft.title || 'Our questions', questions: good }) : '';
  const tvLink = value ? `${siteOrigin()}/party?game=quiz&pack=${value}` : '';
  const phoneLink = value ? `${siteOrigin()}/pass-play?pack=${value}` : '';

  return (
    <Shell kicker="Make your own questions" title="Your questions">
      <p className="lch-sub">Inside jokes, family trivia, the office party. Type up to {PACK_MAX}; they get mixed into the quiz. They live only in the link you share, never on our servers.</p>
      <label className="wg-field">Name your pack
        <input value={draft.title} maxLength={40} placeholder="Family game night" onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
      </label>
      <ol className="wg-qlist">
        {items.map((q, i) => (
          <li key={i} className={cleanQuestion(q) ? 'is-ok' : ''}>
            <input value={q.text} maxLength={120} placeholder="Question" onChange={(e) => set(i, { text: e.target.value })} />
            <input className="wg-right" value={q.right} maxLength={50} placeholder="Right answer" onChange={(e) => set(i, { right: e.target.value })} />
            {q.wrong.map((w, k) => (
              <input key={k} value={w} maxLength={50} placeholder={k === 0 ? 'Wrong answer' : 'Another wrong answer (optional)'}
                onChange={(e) => set(i, { wrong: q.wrong.map((x, j) => (j === k ? e.target.value : x)) })} />
            ))}
            {items.length > 1 && <button type="button" className="lcp-link" onClick={() => setDraft({ ...draft, items: items.filter((_, j) => j !== i) })}>Remove</button>}
          </li>
        ))}
      </ol>
      {items.length < PACK_MAX && <button type="button" className="lc-btn" onClick={() => setDraft({ ...draft, items: items.concat(blank()) })}>+ Add a question</button>}
      <div className="wg-pack-out">
        <p><b>{good.length}</b> question{good.length === 1 ? '' : 's'} ready{good.length < items.length ? ` (${items.length - good.length} still need a question, a right answer and a wrong one)` : ''}.</p>
        {value && (
          <>
            <div className="wg-actions">
              <a className="lc-btn lc-btn-big" href={tvLink}>📺 Play on the TV now</a>
              <a className="lc-btn" href={phoneLink}>📱 Pass the phone with these</a>
              <button type="button" className="lc-btn" onClick={async () => setNote(await shareText(`Play my quiz on Weltzcraft Games: ${tvLink}`))}>📣 Send the link</button>
            </div>
            <p className="lch-sub">Open the link on the TV (or scan this with the TV's browser), then everyone joins with their phone.</p>
            <Qr text={tvLink} />
          </>
        )}
        {note && <p className="lch-sub">{note}</p>}
      </div>
    </Shell>
  );
}
