---
title: Centre de sécurité
description: Ce que Falcoin protège, comment, et là où vous devez encore nous faire confiance.
---

Falcoin vous aide à suivre et à déclarer vos cryptos. Il a été conçu dès la
première ligne autour d'une règle : **même si nos serveurs sont piratés, votre
patrimoine reste illisible, car nous ne détenons jamais vos clés.**

Aucun système n'est inviolable, et nous ne prétendrons pas le contraire. Cette
page explique ce que nous protégeons, comment, et là où il faut encore nous
faire confiance.

## Comment Falcoin protège vos données

- **Vos données vivent dans votre navigateur.** Vos comptes, avoirs et
  transactions sont d'abord stockés sur votre appareil. Nos serveurs n'en
  gardent qu'une copie chiffrée, pour que vous puissiez utiliser Falcoin sur un
  autre appareil.
- **Elles sont chiffrées avant de partir.** Votre navigateur chiffre tout avec
  une clé qui ne le quitte jamais. Nous recevons un contenu chiffré que nous ne
  pouvons pas lire.
- **Nous ne détenons jamais vos clés.** Vous déverrouillez vos données avec une
  passkey, une clé de sécurité, une phrase secrète ou votre kit de secours.
  Aucun ne nous est transmis sous une forme que nous pourrions utiliser.
- **Se connecter et déverrouiller sont deux étapes distinctes.** Se connecter
  prouve qui vous êtes à nos serveurs. Déverrouiller ouvre vos données, dans
  votre navigateur seulement. Une boîte mail ou un mot de passe volés donnent
  accès à votre compte, pas à son contenu.
- **Les calculs se font sur votre appareil.** Valorisations, calculs fiscaux et
  score de sécurité tournent dans votre navigateur, le seul endroit où vos
  données sont lisibles.
- **Le code de l'app est public.** Tout ce qui tourne dans votre navigateur
  est publié sur GitHub, dans
  [falcoin-hq/falcoin-web](https://github.com/falcoin-hq/falcoin-web) : chacun
  peut lire ce qu'il fait de vos données.

## Ce que nous savons de vous

- **Comment vous vous connectez** : votre adresse e-mail, l'adresse e-mail de
  votre compte Google, ou l'adresse de votre portefeuille.
- **Votre offre**, ainsi que la taille et les dates de vos données chiffrées.
- **De votre dernière connexion** : votre adresse IP, le User-Agent de votre
  navigateur (qui indique votre type d'appareil, votre système et votre
  navigateur) et le pays déclaré par votre navigateur. Nous les utilisons
  uniquement pour des statistiques agrégées, par exemple combien de personnes
  utilisent un téléphone, et « Effacer mes données » dans vos réglages les
  supprime.
- **Ni nom, ni numéro de téléphone, ni photo.** Quand vous vous connectez avec
  Google, il nous envoie votre nom et votre photo ; nous les supprimons avant
  de les enregistrer.

L'architecture nous empêche de relier ces données à ce que vous possédez :
votre patrimoine est chiffré avec une clé que nous n'avons jamais.

## Choisir comment se connecter

| Méthode | Ce qu'elle révèle | Notre conseil |
| --- | --- | --- |
| Google | Google apprend que vous utilisez Falcoin. Nous recevons votre adresse e-mail. | La plus simple. Convient à la plupart des gens. |
| E-mail | Nous connaissons votre adresse e-mail. | Utilisez un alias e-mail créé uniquement pour Falcoin. |
| Portefeuille | Aucun e-mail. Votre adresse, et son contenu public sur la blockchain, sont liés à votre compte. | La plus confidentielle, avec un portefeuille dédié à Falcoin. |
| Passkey | Rien de plus que ce que votre compte contient déjà. | La plus pratique : votre appareil, votre gestionnaire de mots de passe ou votre clé de sécurité vous connecte. |

**Les alias e-mail.** Un alias est une adresse créée pour un seul site par un
service de relais, comme Masquer mon adresse e-mail d'Apple, Firefox Relay,
SimpleLogin de Proton ou DuckDuckGo Email Protection. Il transfère les messages
vers votre vraie boîte, et vous pouvez le désactiver à tout moment. Une liste
des utilisateurs d'un outil crypto est une liste de cibles de phishing : un
alias en tient votre vraie adresse à l'écart.

**Un portefeuille dédié.** Tout ce qui est sur une blockchain est public. Si
vous vous connectez avec votre portefeuille principal, votre compte Falcoin
devient lié à tout ce que ce portefeuille contient et a fait. Créez un
portefeuille vide, utilisé uniquement pour vous connecter à Falcoin.

## Recommandations

- **Activez un second facteur** dans vos réglages, avec une application
  d'authentification : un mot de passe ou une passkey volés ne suffisent alors
  plus à ouvrir votre compte.
- **Pour cacher d'où vous vous connectez**, utilisez un VPN : il remplace votre
  adresse IP et votre pays.
- **Pour cacher avec quoi vous vous connectez**, utilisez une extension de
  navigateur qui modifie votre User-Agent.
- **Utilisez Falcoin dans un profil de navigateur dédié, sans extension.** Une
  extension malveillante peut lire tout ce qu'une page affiche.
- **Clés API des exchanges : en lecture seule.** Ne donnez jamais de droits de
  trading ou de retrait. Falcoin le vérifie quand vous importez un compte.
- **Gardez votre kit de secours hors ligne**, et configurez une méthode de
  déverrouillage pour tous les jours, comme une passkey.
- **Préférez une phrase secrète générée** à une phrase choisie.

## Points de confiance et limites

Être honnête sur les limites fait partie de la promesse.

- **La livraison du code.** Nos serveurs livrent le code qui chiffre vos
  données. Une chaîne de build ou une dépendance compromise pourrait livrer un
  code qui les divulgue. Nous réduisons ce risque avec une politique de sécurité
  du contenu (CSP) stricte, des dépendances épinglées et des changements relus ;
  nous ne pouvons pas le supprimer entièrement, comme toute application web
  chiffrée.
- **Le proxy des exchanges.** Pour importer un compte d'exchange, votre
  navigateur signe chaque requête avec votre secret API, qui ne le quitte
  jamais. Les requêtes passent par notre proxy, qui voit donc les réponses
  (soldes et historique) en transit, avec l'identifiant de votre compte. Le
  proxy ne relaie que des requêtes de lecture et n'enregistre aucun contenu.
  Son code est public, mais personne ne peut vérifier de l'extérieur que le
  proxy que nous faisons tourner est construit à partir de lui : c'est là que
  vous devez nous faire confiance.
- **Les métadonnées.** Nous voyons quand et dans quelle mesure vos données
  chiffrées changent, quels exchanges vous utilisez, et vos adresses IP.
- **Votre appareil.** Un logiciel malveillant ou une extension malveillante
  peut lire ce que la page affiche. Cela échappe à notre contrôle.
- **Nos prestataires.** Cloudflare et Supabase voient le trafic et les
  métadonnées. Une réquisition judiciaire auprès d'eux ne donnerait que du
  contenu chiffré et des métadonnées.

## Signaler une vulnérabilité

Écrivez à [security@falcoin.app](mailto:security@falcoin.app). Merci de ne pas
la rendre publique avant que nous ayons eu le temps de la corriger.

Voir aussi la [politique de confidentialité](../privacy/).
