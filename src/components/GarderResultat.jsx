import { useEffect, useState } from 'react';

// « Garder mon résultat dans mon espace » (espace participante du Cercle des Femmes).
// Le test reste ouvert à toutes, sans compte. Seul le résultat (type, aile, scores, centres)
// est envoyé, et seulement si on clique : les réponses au questionnaire ne quittent jamais l'onglet.
const ESPACE = 'https://booking.lecercledesfemmes.org';

// Résultat dans l'adresse de l'espace (JSON en base64url), pour celles qui ne sont pas connectées.
function encoder(donnees) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(donnees)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function donneesResultat(profil, resultat) {
  return {
    type: profil.type,
    wing: profil.aile || null,
    wingShare: profil.poidsAile || 0,
    reliability: profil.fiabilite,
    scores: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(t => [t, resultat.pourcentages[t]])),
    centres: resultat.centres
  };
}

export default function GarderResultat({ donnees }) {
  const [session, setSession] = useState(null); // null = inconnue, { loggedIn, firstName }
  const [etat, setEtat] = useState('repos'); // repos | envoi | garde | erreur

  useEffect(() => {
    fetch(ESPACE + '/api/compte?action=session', { credentials: 'include' })
      .then(r => (r.ok ? r.json() : { loggedIn: false }))
      .then(setSession)
      .catch(() => setSession({ loggedIn: false }));
  }, []);

  const garder = async () => {
    if (!session?.loggedIn) {
      // Pas connectée : l'espace s'ouvre dans un nouvel onglet (connexion ou création), le résultat est proposé là-bas.
      window.open(ESPACE + '/compte?enneagramme=' + encoder(donnees), '_blank', 'noopener');
      return;
    }
    setEtat('envoi');
    try {
      const r = await fetch(ESPACE + '/api/compte?action=enneagram', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(donnees)
      });
      if (r.status === 401) {
        setSession({ loggedIn: false });
        setEtat('repos');
        return;
      }
      setEtat(r.ok ? 'garde' : 'erreur');
    } catch {
      setEtat('erreur');
    }
  };

  if (etat === 'garde') {
    return (
      <p className="garder garder-ok" role="status">
        ✓ Enregistré dans ton espace. <a href={ESPACE + '/compte#enneagramme'} target="_blank" rel="noopener">Voir mon espace</a>
      </p>
    );
  }
  return (
    <div className="garder">
      <button className="bouton secondaire" onClick={garder} disabled={etat === 'envoi'}>
        {etat === 'envoi' ? 'Enregistrement…' : 'Garder mon résultat dans mon espace'}
      </button>
      <p className="note">
        {etat === 'erreur'
          ? 'Le résultat n\'a pas pu être enregistré. Réessaie dans un instant.'
          : session?.loggedIn
            ? `Connectée en tant que ${session.firstName}. Seul ton résultat est envoyé, jamais tes réponses.`
            : 'Facultatif. Seul ton résultat est envoyé, jamais tes réponses.'}
      </p>
    </div>
  );
}
