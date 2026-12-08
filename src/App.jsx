import { useMemo, useState } from 'react';
import questionnaire from './data/questionnaire.json';
import { calculerType, appliquerDepartage } from './lib/calcul.js';
import { construireProfil } from './lib/profil.js';
import GarderResultat, { donneesResultat } from './components/GarderResultat.jsx';
import SchemaEnneagramme from './components/SchemaEnneagramme.jsx';
import { CREDITS } from './lib/credits.js';

const QUESTIONS = questionnaire.questions;

// Ordre des questions tiré au hasard (Fisher-Yates) à chaque lancement et à chaque nouveau test.
function melanger(liste) {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

export default function App() {
  // Tout reste en mémoire dans l'onglet. Seul le résultat peut être envoyé, et seulement sur demande (« Garder mon résultat »).
  const [etape, setEtape] = useState('accueil');
  const [index, setIndex] = useState(0);
  const [reponses, setReponses] = useState({});
  const [typeChoisi, setTypeChoisi] = useState(null);
  const [ordre, setOrdre] = useState(() => melanger(QUESTIONS));

  const recommencer = () => {
    setOrdre(melanger(QUESTIONS));
    setReponses({});
    setIndex(0);
    setTypeChoisi(null);
    setEtape('accueil');
  };

  const repondre = (valeur) => {
    const q = ordre[index];
    setReponses(r => ({ ...r, [q.id]: valeur }));
    if (index < QUESTIONS.length - 1) setIndex(index + 1);
    else setEtape('resultats');
    window.scrollTo(0, 0);
  };

  return (
    <div className="page">
      <header className="entete">
        <button className="logo" onClick={recommencer} aria-label="Retour à l'accueil">
          Enneagrammez-vous
        </button>
      </header>
      <main className="contenu">
        {etape === 'accueil' && <Accueil onCommencer={() => setEtape('questions')} />}
        {etape === 'questions' && (
          <Question
            q={ordre[index]}
            index={index}
            valeur={reponses[ordre[index].id]}
            onRepondre={repondre}
            onPrecedent={() => (index === 0 ? setEtape('accueil') : setIndex(index - 1))}
          />
        )}
        {etape === 'resultats' && (
          <Resultats
            reponses={reponses}
            typeChoisi={typeChoisi}
            onChoisirType={setTypeChoisi}
            onRecommencer={recommencer}
          />
        )}
      </main>
      <footer className="pied">
        Tes réponses restent dans cet onglet et disparaissent quand tu le fermes. Si tu le souhaites, tu peux garder ton résultat (jamais tes réponses) dans ton espace du Cercle des Femmes.
      </footer>
    </div>
  );
}

function Accueil({ onCommencer }) {
  return (
    <section className="carte">
      <h1>Découvre ton type ennéagramme</h1>
      <p>
        {QUESTIONS.length} affirmations, environ 7 minutes pour te découvrir un peu plus.
        <br />
        À la fin, tu découvriras ton type principal, ton aile et tu pourras télécharger un récapitulatif de ton profil en PDF.
      </p>
      <p className="consigne">{questionnaire.consigne}</p>
      <button className="bouton principal" onClick={onCommencer}>Commencer le test</button>
      <p className="source">{CREDITS}</p>
    </section>
  );
}

function Question({ q, index, valeur, onRepondre, onPrecedent }) {
  const progression = Math.round((index / QUESTIONS.length) * 100);
  return (
    <section className="carte">
      <div className="progression" role="progressbar" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={QUESTIONS.length}>
        <div className="progression-barre" style={{ width: `${progression}%` }} />
      </div>
      <p className="compteur">Question {index + 1} sur {QUESTIONS.length}</p>
      <h2 className="affirmation">{q.texte}</h2>
      <div className="points" role="radiogroup" aria-label="Ta réponse">
        {questionnaire.echelle.map(e => (
          <button
            key={e.valeur}
            role="radio"
            aria-checked={valeur === e.valeur}
            className={`point${valeur === e.valeur ? ' choisi' : ''}`}
            onClick={() => onRepondre(e.valeur)}
          >
            <span className="point-rond" aria-hidden="true" />
            <span className="point-libelle">{e.libelle}</span>
          </button>
        ))}
      </div>
      <button className="bouton lien" onClick={onPrecedent}>← Précédent</button>
    </section>
  );
}

function Resultats({ reponses, typeChoisi, onChoisirType, onRecommencer }) {
  // La question de départage est tirée au hasard une seule fois par jeu de réponses.
  const brut = useMemo(() => calculerType(questionnaire, reponses), [reponses]);
  const resultat = useMemo(
    () => (typeChoisi == null ? brut : appliquerDepartage(brut, typeChoisi)),
    [brut, typeChoisi]
  );
  const profil = useMemo(() => construireProfil(questionnaire, resultat), [resultat]);
  const [pdfEnCours, setPdfEnCours] = useState(false);

  const telecharger = async () => {
    setPdfEnCours(true);
    try {
      // Chargé à la demande pour garder l'app légère.
      const { genererPdf } = await import('./lib/pdf.js');
      genererPdf(profil, questionnaire, reponses);
    } finally {
      setPdfEnCours(false);
    }
  };

  if (!profil) {
    const { question, options } = brut.questionDepartage;
    return (
      <section className="carte">
        <h1>Encore une question</h1>
        <p>Tes réponses placent plusieurs types très près l'un de l'autre. Pour les départager :</p>
        <h2 className="affirmation">{question}</h2>
        <div className="echelle">
          {options.map(o => (
            <button key={o.type} className="choix" onClick={() => onChoisirType(o.type)}>
              <strong className="choix-titre">{o.titre}</strong>
              <span className="choix-texte">{o.texte}</span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  const { type, aile, infos } = profil;
  return (
    <>
      <section className="carte resultat">
        <p className="surtitre">Ton type principal</p>
        <div className="type-badge">{type}</div>
        <h1>{infos.nom}</h1>
        {aile && <p className="aile">Aile {aile} : {profil.nomAile} <span className="notation">({type}w{aile})</span></p>}
        {!aile && <p className="aile">Pas d'aile dominante</p>}
        <p className={`fiabilite fiabilite-${profil.fiabilite === 'net' ? 'net' : 'doute'}`}>{profil.texteFiabilite}</p>
        <p className="portrait">{infos['fierte-evitement']}</p>
        <dl className="traits">
          <div><dt>Passion</dt><dd>{infos.passion}</dd></div>
          <div><dt>Centre</dt><dd>{profil.nomCentre}</dd></div>
        </dl>
        {profil.fiabilite !== 'net' && (
          <p className="note">Type le plus proche : {profil.second}, {profil.nomSecond}.</p>
        )}
      </section>

      <section className="carte">
        <h2>Ta place sur le cercle</h2>
        <SchemaEnneagramme profil={profil} />
        <p className="note">Les lignes relient les types entre eux : plus elles sont lumineuses, plus elles passent près de ton profil.</p>
      </section>

      <section className="carte">
        <h2>Scores par type</h2>
        <ul className="barres">
          {profil.classement.map(l => (
            <li key={l.type} className={l.type === type ? 'actif' : ''}>
              <span className="barre-libelle">{l.type}. {l.nom}</span>
              <span className="barre-fond"><span className="barre" style={{ width: `${l.pourcentage}%` }} /></span>
              <span className="barre-valeur">{l.pourcentage} %</span>
            </li>
          ))}
        </ul>
        <h2>Centres</h2>
        <ul className="barres">
          {profil.centres.map(c => (
            <li key={c.nom}>
              <span className="barre-libelle">{c.nom}</span>
              <span className="barre-fond"><span className="barre" style={{ width: `${c.pourcentage}%` }} /></span>
              <span className="barre-valeur">{c.pourcentage} %</span>
            </li>
          ))}
        </ul>
        <p className="note">Les centres sont donnés à titre indicatif.</p>
      </section>

      <div className="actions">
        <button className="bouton principal" onClick={telecharger} disabled={pdfEnCours}>
          {pdfEnCours ? 'Préparation…' : 'Télécharger le récapitulatif (PDF)'}
        </button>
        <button className="bouton secondaire" onClick={onRecommencer}>Refaire le test</button>
      </div>
      <GarderResultat donnees={donneesResultat(profil, resultat)} />
    </>
  );
}
