import React, { useEffect, useState } from 'react';
import { alertStatus, refreshLeagueAlerts, turnOnLeagueAlerts } from '../native/leaguePush';

/** "Turn on alerts" card on My Leagues, only in the Hood League iPhone app until alerts are on. */
export default function LeagueAlerts() {
  const [status, setStatus] = useState('none');
  const [note, setNote] = useState('');

  useEffect(() => {
    let live = true;
    alertStatus().then((s) => { if (live) setStatus(s); });
    refreshLeagueAlerts().catch(() => {});
    return () => { live = false; };
  }, []);

  if (status !== 'ask' && !note) return null;
  const turnOn = async () => {
    const r = await turnOnLeagueAlerts();
    setNote(r.ok ? "Alerts are on. We'll ping you when your draft room opens and with your weekly start/sit." : r.reason);
    setStatus(await alertStatus());
  };
  return (
    <section className="card league-alerts">
      <div>
        <strong>Get draft alerts</strong>
        <p>{note || 'A ping when your commissioner opens the draft room, plus your start/sit picks every Wednesday in season.'}</p>
      </div>
      {!note && <button type="button" className="create-button" onClick={turnOn}>Turn on alerts</button>}
    </section>
  );
}
