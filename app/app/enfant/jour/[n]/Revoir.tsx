"use client";

// mots ratés du jour, à retravailler ; toucher un mot le fait entendre
export default function Revoir({ mots }: { mots: string[] }) {
  function dire(m: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(m); u.lang = "fr-FR"; u.rate = 0.75;
    window.speechSynthesis.speak(u);
  }
  return (
    <section className="revoir">
      <h2>Mes mots à retravailler</h2>
      {mots.length ? <>
        <p>Écoute un mot, écris-le sur ta feuille, puis vérifie.</p>
        <div>{mots.map(m => <button key={m} type="button" onClick={() => dire(m)}>{m}</button>)}</div>
      </> : <p>Aucune erreur. Bravo !</p>}
    </section>
  );
}
