# Système digital multiservices sécurisé de Le CoinParadis

**Business Functional Process and Security Blueprint**  
Version de travail 1.0 — destiné aux ateliers de validation métier et à la préparation de la conception détaillée

> Ce document décrit un système cible. Il distingue systématiquement les faits recueillis, les exigences déduites, les recommandations et les décisions qui restent à confirmer. Il ne constitue ni une certification de sécurité, ni un avis juridique, fiscal ou comptable.

---

# 1. Mode d’emploi et statut des informations

## 1.1 Public et usages

Ce blueprint s’adresse à la direction, aux responsables opérationnels et aux futurs utilisateurs de Le CoinParadis, ainsi qu’aux analystes, concepteurs, développeurs, testeurs et spécialistes de sécurité. Il doit servir à :

- valider le fonctionnement réel et les responsabilités ;
- préparer une spécification des exigences logicielles (SRS) ;
- cadrer les écrans, API, données, contrôles et tests ;
- découper un programme de réalisation progressif ;
- conserver visibles les décisions encore ouvertes.

## 1.2 Légende de preuve

| Statut | Signification | Usage dans ce document |
|---|---|---|
| **Confirmé** | Réponse explicitement renseignée dans la fiche de cadrage | Peut être traité comme besoin client, sous réserve de validation finale |
| **Exigence dérivée** | Nécessaire pour rendre un besoin confirmé cohérent et exploitable | À valider lors de la conception détaillée |
| **Recommandé** | Pratique proposée pour réduire un risque ou améliorer l’exploitation | Décision cible proposée, non attribuée au client |
| **Hypothèse** | Choix provisoire permettant de poursuivre la modélisation | Ne doit pas être implémenté sans revue |
| **À valider** | Question métier, juridique, financière ou technique non tranchée | Inscrite au registre de la section 27 |

## 1.3 Règles de lecture

- Un identifiant `CP-...` désigne une exigence traçable.
- Un identifiant `WF-...` désigne un workflow métier.
- Un identifiant `CTRL-...` désigne un contrôle de sécurité, de fraude ou d’audit.
- Un identifiant `DAV-...` désigne une décision, hypothèse ou validation attendue.
- Les états sont explicites ; une opération critique ne peut pas contourner la transition autorisée.
- « Supprimer » signifie, sauf pour des brouillons sans valeur probante, désactiver, annuler ou anonymiser selon une procédure tracée.

## 1.4 Source et limites documentaires

La source primaire est `Fiche_cadrage_systeme_multiservices_securise.docx`, version 1.0, intitulée « Coin Paradis ». Elle contient douze pages et treize tableaux. De nombreuses réponses sont restées vides ; les sections véhicule, sécurité, infrastructure, intégrations, priorités et déploiement n’ont pas été renseignées. L’hôtellerie n’y possède pas de processus dédié. Les mentions de coiffure/esthétique se limitent principalement à la caisse et à la fiche client.

---

# 2. Synthèse exécutive

Le CoinParadis a besoin d’une plateforme unique capable d’orchestrer cinq métiers différents sans les réduire à un modèle artificiellement uniforme. Le cœur commun gère l’identité, les clients, les réservations, les factures, paiements, caisses, stocks, achats, actifs, notifications, documents, rapports et preuves d’audit. Les modules restaurant, beauté, studio, véhicules et hôtel conservent leurs ressources, états, règles tarifaires et risques propres.

La proposition est une application web progressive (PWA) multi-site, « cloud-first », API-first, construite initialement comme un monolithe modulaire. Une base relationnelle protège les transactions ; un stockage objet conserve les pièces et médias ; une file d’événements découple notifications et intégrations ; un journal append-oriented conserve les actions sensibles. Cette architecture évite la complexité prématurée des microservices tout en maintenant des frontières de modules explicites.

Les gains attendus sont : une seule vérité pour les clients et transactions, prévention des doubles réservations, transmission fiable des commandes, contrôle des gratuités et remboursements, rapprochement des caisses, traçabilité des stocks et cautions, vue consolidée pour la direction et preuves exploitables lors d’un incident.

### Diagramme D01 — Écosystème de Le CoinParadis

```mermaid
flowchart LR
    Client["Clients particuliers et entreprises"]
    Staff["Employés et responsables"]
    Supplier["Fournisseurs et prestataires"]
    Platform["Plateforme Le CoinParadis"]
    Restaurant["Restauration"]
    Beauty["Beauté et coiffure"]
    Studio["Studio de musique"]
    Vehicle["Location de véhicules"]
    Hotel["Hôtellerie"]
    Pay["Banque, carte et Mobile Money"]
    Notify["Email, SMS et messagerie"]
    Accounting["Comptable et exports"]
    Client --> Platform
    Staff --> Platform
    Supplier --> Platform
    Platform --> Restaurant
    Platform --> Beauty
    Platform --> Studio
    Platform --> Vehicle
    Platform --> Hotel
    Platform <--> Pay
    Platform --> Notify
    Platform --> Accounting
```

**Ce que ce workflow signifie pour Le CoinParadis.** Les cinq activités utilisent le même socle, mais une action dans un métier n’accorde pas automatiquement l’accès aux données détaillées des autres métiers.

---

# 3. Compréhension actuelle et limites de la source

## 3.1 Synthèse des preuves

| Élément | Compréhension actuelle | Statut | Risque ou lacune | Implication cible |
|---|---|---|---|---|
| Enseigne | Coin Paradis / Le CoinParadis | Confirmé | Graphie juridique non confirmée | Nom commercial configurable |
| Restaurant sur place | QR ou tablette à table, assistance serveur | Confirmé | Identité de table et contrôle d’envoi non décrits | Session de table et commande signée par canal |
| Cuisine | Écran et imprimante ; alerte du serveur sur montre | Confirmé | Priorité « arrivée et complexité » ambiguë | KDS, tickets, temps cible et priorité explicite |
| Appel serveur | Sonnette de table et notification portable | Confirmé | Matériel et protocole inconnus | Adaptateur optionnel et accusé de réception |
| Réservation restaurant | Réservation perdue après un retard, exemple d’une heure | À valider | Exemple possiblement non contractuel | Délai configurable par activité |
| Attente restaurant | Cocktail de bienvenue et zone d’attente | Confirmé | Gratuité non contrôlée | Motif, plafond et autorisation tracés |
| Stock restaurant | Tous produits, unités variables, seuils et inventaire hebdomadaire | Confirmé | « Stock manager seul » bloque les consommations métiers | Droits séparés : consultation, mouvement, ajustement, approbation |
| Achats | Fournisseurs par métier, recherche du meilleur prix, paiement à 30 jours | Confirmé | Sélection et engagement sans contrôle défini | Demande, comparaison, commande et réception séparées |
| Studio | Enregistrement, répétition, location d’espace, cours | Confirmé | Tarifs et livrables incomplets | Catalogue configurable par type de session |
| Session studio | 30 % d’acompte, 4 heures, tolérance de 15 minutes | Confirmé | Remboursement et dépassement non définis | Réservation, acompte, compteur et avenant |
| Annulation studio | Avant 24 h : report ; maximum deux reports ; tardive : acompte perdu | Confirmé | « Dernière minute » doit être formalisée | Politique versionnée dans le contrat |
| Local studio | Une salle d’environ 70 m², fonctionnement 24 h/24 et 7 j/7 | Confirmé | Sécurité du travail et disponibilité du personnel inconnues | Calendriers salle/personnel distincts |
| Fichiers studio | Accès, propriété intellectuelle, sauvegarde en attente | À valider | Risque élevé de perte/divulgation | Coffre objet, droits par projet, version et livraison |
| Paiements | Espèces, carte, Wave et Orange | Confirmé | Fournisseurs, devises et frais inconnus | Adaptateurs de paiement et références externes |
| Caisses | Caisses séparées esthétique, restauration, studio | Confirmé | Véhicule et hôtel absents | Caisse logique par activité/site, consolidation direction |
| Actions sensibles | Manager pour remise, annulation, remboursement, prix, dépense | Confirmé | Auto-approbation possible | Initiateur distinct de l’approbateur |
| Documents | Ticket, facture, rapport de caisse | Confirmé | Avoirs, reçus et contrats incomplets | Générateur documentaire versionné |
| Comptabilité | Export vers comptable, aucun logiciel retenu | Confirmé | Format et fréquence inconnus | Interface d’export configurable |
| Client | Fiche souhaitée pour coiffure et studio | Confirmé | Partage interservices non défini | Profil commun minimal et dossiers restreints |
| Fidélité | Points/promotions/coupons souhaités | Confirmé | Règles et passif financier inconnus | Moteur promotionnel contrôlé |
| Véhicules | Questionnaire non renseigné | À valider | Domaine à haut risque non décrit | Modèle proposé, atelier obligatoire |
| Hôtellerie | Aucun processus PMS explicite dans la source | À valider | Besoin introduit par la mission | Modèle proposé, atelier obligatoire |
| Beauté | Coiffure mentionnée, processus non décrit | À valider | Planning, produits et commissions inconnus | Modèle salon configurable |
| Taxes et devises | TVA « généralement 18 % », EUR et USD mentionnés | À valider | Juridiction et monnaie fonctionnelle inconnues | Taxes/devise paramétrables, validation comptable/juridique |

## 3.2 Contradictions et risques immédiats

1. Le manager est indiqué comme pouvant ouvrir/clôturer la caisse et autoriser des corrections : sans séparation, il peut créer et approuver son propre écart.
2. L’accès au stock est présenté comme réservé au gestionnaire, alors que serveurs, cuisine, beauté, hôtel et maintenance doivent créer des consommations encadrées.
3. La priorité cuisine est à la fois chronologique et dépendante de la complexité, sans arbitre ni règle mesurable.
4. Les gratuités de bienvenue et de fidélité sont souhaitées mais sans budget, seuil ni preuve.
5. Le studio fonctionne en continu avec un seul ingénieur annoncé ; le calendrier ressource/personnel doit empêcher une réservation impossible.
6. Les données fiscales, juridiques, de conservation et de protection des données ne sont pas confirmées.

---

# 4. Principes directeurs et modèle opérationnel cible

1. **Une seule source de vérité** pour chaque client, ressource, réservation, facture, paiement et mouvement de stock.
2. **Moindre privilège et refus par défaut** : aucun droit implicite lié au seul fait d’être employé.
3. **Séparation des fonctions** : l’initiateur ne valide pas sa propre opération sensible.
4. **Traçabilité de bout en bout** : document commercial, paiement, caisse, stock et audit sont reliés.
5. **États explicites** : toute transition vérifie rôle, préconditions, motif et preuve.
6. **Aucune suppression silencieuse** : contrepassation, annulation ou anonymisation contrôlée.
7. **Règles configurables et versionnées** : tarifs, taxes, délais, seuils, promotions et politiques.
8. **Partage minimal des données** : profil commun, dossiers spécialisés cloisonnés.
9. **Défaillance sûre** : une intégration indisponible ne transforme pas un échec en succès.
10. **Réconciliation** : les totaux opérationnels sont comparés aux fournisseurs financiers et au comptage physique.

Le modèle opérationnel retient une organisation multi-site et multi-activité. Chaque opération porte un `site`, une `businessUnit`, un acteur et un contexte de caisse ou de réservation. La direction voit les agrégats autorisés ; les équipes voient leur périmètre.

---

# 5. Acteurs, responsabilités et personas

## 5.1 Catalogue des 26 rôles

| N° | Rôle | Responsabilités et interactions | Interdit ou soumis à approbation |
|---:|---|---|---|
| 1 | Propriétaire / Direction | Stratégie, politiques, consolidation | Ne modifie pas directement les transactions clôturées |
| 2 | Directeur général / Gérant | Supervision multiservice, approbations | Pas d’auto-approbation |
| 3 | Responsable financier / Comptable | Contrôles, exports, rapprochements | Ne tient pas seul la caisse physique |
| 4 | Caissier | Encaissements, session de caisse | Pas de remboursement/écart auto-validé |
| 5 | Responsable achats | Consultation, commandes fournisseurs | Ne valide pas seul la réception qu’il a commandée |
| 6 | Gestionnaire de stock | Réceptions, transferts, inventaires | Ajustement important soumis à approbation |
| 7 | Administrateur technique | Comptes, configuration technique, disponibilité | Aucune autorité commerciale implicite |
| 8 | Auditeur / Contrôle interne | Lecture des preuves et anomalies | Lecture seule, exports tracés |
| 9 | Support / Sécurité | Incidents, supervision, assistance | Accès temporaire et justifié aux données |
| 10 | Client | Réservations, commandes, paiements, documents | Aucun accès aux dossiers d’autrui |
| 11 | Fournisseur | Devis, livraison, documents | Aucun accès aux marges ou aux autres fournisseurs |
| 12 | Responsable restaurant | Menu, service, exceptions opérationnelles | Gratuité/remise selon seuil |
| 13 | Serveur | Tables, commandes, service, appel client | Pas de changement de prix ni suppression |
| 14 | Responsable cuisine | KDS, priorités, indisponibilités | Pas d’encaissement |
| 15 | Cuisinier | Préparation et consommation recette | Pas d’ajustement de stock libre |
| 16 | Livreur | Prise en charge et preuve de livraison | Pas de modification facture après départ |
| 17 | Responsable beauté | Catalogue, planning, affectations | Commission corrigée avec approbation |
| 18 | Coiffeur / Styliste | Exécution, produits utilisés, historique utile | Pas d’accès global aux finances/identités |
| 19 | Responsable studio | Planning, devis, projets, livraison | Remise/effacement de fichier contrôlé |
| 20 | Ingénieur du son | Session, équipement, versions audio | Pas de divulgation ou partage non autorisé |
| 21 | Agent de location | Devis, dossier client, contrat, remise | Ne libère pas seul une caution litigieuse |
| 22 | Gestionnaire de flotte | Véhicules, disponibilité, inspections | Remise de dommage soumise à approbation |
| 23 | Chauffeur | Convoyage, kilométrage, preuve | Pas de changement de contrat/tarif |
| 24 | Technicien maintenance | Ordres de travail et pièces | Ne remet pas en service sans contrôle requis |
| 25 | Responsable / Réceptionniste hôtel | Réservation, arrivée, séjour, départ | Séjour gratuit ou remise soumis à approbation |
| 26 | Gouvernante / Housekeeping | Chambre sale, nettoyage, inspection assignée | Pas d’accès aux paiements ni aux pièces d’identité |

## 5.2 Matrice d’accès synthétique

Légende : `L` lecture, `C` créer, `M` modifier, `A` approuver, `E` exporter, `—` interdit. Les droits finaux sont limités par site, activité, horaire, propriété de dossier et état.

| Rôle-type | Opérations métier | Paiement/caisse | Stock/achat | Données sensibles | Audit/configuration |
|---|---|---|---|---|---|
| Direction | L | L | L | L agrégée | L/E |
| Gérant | L/C/M/A | L/A | L/A | L justifiée | L |
| Finance | L | L/M/A/E | L | L financière | L/E |
| Caissier | L | C/M limité | — | Minimale | Ses événements |
| Achats | C/M | L engagements | C/M | Fournisseurs | Ses événements |
| Stock | L | — | C/M | — | Ses événements |
| Admin technique | — | — | — | Métadonnées minimales | C/M technique |
| Auditeur | L | L/E | L/E | Masquée | L/E |
| Managers métier | L/C/M/A limité | L/A limité | L | Métier | L métier |
| Agents opérationnels | L/C/M état | C si autorisé | Consommation | Besoin d’en connaître | Leurs événements |
| Client | Ses dossiers | Ses paiements | — | Ses données | — |

---

# 6. Gouvernance, séparation des fonctions et approbations

## 6.1 Matrice d’approbation

| Action | Initiateur | Approbateur | Seuil | Preuve | Audit |
|---|---|---|---|---|---|
| Remboursement | Caissier/agent | Manager ou finance distinct | Configurable | Paiement, motif, justificatif | Avant/après + décision |
| Annulation après paiement | Agent métier | Manager | Toute valeur | Commande/facture et motif | Contrepassation liée |
| Remise/gratuité | Agent métier | Manager selon plafond | Configurable | Campagne ou motif | Valeur évitée et bénéficiaire |
| Correction de caisse | Caissier | Finance/gérant | Toute valeur | Comptage et explication | Écart et approbateur |
| Ajustement de stock | Gestionnaire stock | Manager distinct | Quantité/valeur configurable | Inventaire/photo | Mouvement immuable |
| Nouveau fournisseur | Achats | Direction/finance | Toute création | Identification et coordonnées | Création/modification |
| Dommage véhicule abandonné | Flotte | Gérant/finance | Configurable | Inspection, photos, devis | Décision et montant |
| Dépense | Demandeur | Budget owner | Configurable | Facture/reçu | Centre de coût |
| Changement de prix/taxe | Manager | Direction/finance | Toute modification | Version et date d’effet | Ancienne/nouvelle valeur |
| Correction commission | Manager métier | Finance | Toute correction | Service et règle | Ancien/nouveau calcul |
| Réouverture de caisse | Caissier/manager | Finance distinct | Toute session clôturée | Motif et comptage | Événement critique |
| Droits privilégiés | Manager/Admin | Propriétaire du système | Toute élévation | Ticket et durée | Alerte sécurité |
| Anonymisation client | DPO/rôle désigné | Juridique/direction | Toute demande | Base et périmètre | Preuve sans données effacées |

## 6.2 Règles obligatoires

- `CP-GEN-001` Toute approbation sensible doit conserver initiateur, approbateur, motif, preuve, date et résultat.
- `CP-GEN-002` Une personne ne peut approuver une action qu’elle a initiée.
- `CP-GEN-003` Les seuils sont versionnés et appliqués selon site, activité et devise.
- `CP-GEN-004` Une délégation possède une période, un périmètre et une approbation ; elle n’est jamais permanente par défaut.
- `CP-GEN-005` Un refus n’efface pas la demande et reste consultable par l’audit.

---

# 7. Architecture modulaire cible

## 7.1 Choix d’architecture

**Recommandé.** Un monolithe modulaire évite les transactions distribuées et simplifie l’exploitation initiale. Les modules communiquent par interfaces internes et événements métier. Ils pourront être extraits uniquement si le volume, l’autonomie d’équipe ou une contrainte réglementaire le justifie.

### Diagramme D02 — Architecture logique

```mermaid
flowchart TB
    UI["PWA clients et opérations"]
    API["API et contrôle d'accès"]
    IAM["IAM et politiques"]
    Shared["CRM, réservation, facturation, caisse"]
    Domains["Restaurant, beauté, studio, véhicules, hôtel"]
    Ops["Stocks, achats, actifs, maintenance"]
    Audit["Audit, fraude, reporting"]
    DB[("Base transactionnelle")]
    Object[("Stockage objet chiffré")]
    Queue["File d'événements"]
    Edge["Connecteur local imprimante/KDS"]
    External["Paiement, notification, comptabilité, livraison"]
    UI --> API
    API --> IAM
    API --> Shared
    API --> Domains
    API --> Ops
    Shared --> DB
    Domains --> DB
    Ops --> DB
    API --> Object
    Shared --> Queue
    Domains --> Queue
    Queue --> Audit
    Queue --> External
    Queue --> Edge
```

**Ce que ce workflow signifie pour Le CoinParadis.** Une panne de notification ne doit pas annuler un paiement réussi ; l’événement est conservé et rejoué. Les modules partagent les identifiants sans accéder librement à toutes les données.

## 7.2 Frontières et interfaces conceptuelles

| Interface | Responsabilité | Données minimales | Échec attendu |
|---|---|---|---|
| `PaymentProvider` | Initialiser, confirmer, annuler, rembourser | Montant, devise, idempotency key, référence | Statut indéterminé à réconcilier |
| `MobileMoneyProvider` | Demande de paiement et callback | Téléphone masqué, opérateur, référence | Expiration/rejet/retard callback |
| `NotificationProvider` | Envoyer un message transactionnel | Modèle, canal, destinataire, consentement | Mise en file et retry borné |
| `AccountingExport` | Produire écritures ou fichier de synthèse | Période, comptes, taxes, références | Export rejeté, jamais perte des sources |
| `DeliveryProvider` | Cotation, affectation, suivi, preuve | Adresse, commande, livreur, statut | Livraison manuelle contrôlée |
| `ObjectStorage` | Stocker documents, photos, audio | Clé opaque, type, taille, hash, accès | Quarantaine/indisponibilité |
| `EdgeConnector` | Imprimer et relayer vers dispositifs locaux | Ticket signé, appareil, accusé | File locale et réimpression tracée |

`CP-ARC-001` Toutes les commandes d’écriture exposées par API utilisent une clé d’idempotence ou une protection équivalente.  
`CP-ARC-002` Les intégrations utilisent TLS, secrets gérés, délai d’expiration, retry borné et circuit breaker.  
`CP-ARC-003` Les événements sensibles portent corrélation, acteur, entité, version et horodatage serveur.  
`CP-ARC-004` L’observabilité sépare journaux techniques, audit métier et données analytiques.

---

# 8. Client et CRM unifiés

## 8.1 Modèle de partage

Le profil commun contient un identifiant interne, nom affiché, contacts vérifiés, préférences de langue, consentements et indicateurs de qualité. Il peut représenter un client anonyme, particulier enregistré ou entreprise. Les pièces d’identité, contrats véhicule, détails de séjour, notes beauté et enregistrements audio sont des sous-dossiers à accès restreint.

`CP-CRM-001` Un client de passage peut être facturé sans création d’un profil marketing.  
`CP-CRM-002` La déduplication propose des correspondances sur contacts normalisés mais exige une validation avant fusion.  
`CP-CRM-003` Une fusion conserve les identifiants antérieurs, la preuve et une possibilité de correction.  
`CP-CRM-004` Les consentements opérationnels et marketing sont séparés, horodatés et révocables.  
`CP-CRM-005` La fidélité fonctionne sur un ledger de points, sans modification directe du solde.  
`CP-CRM-006` Les plaintes possèdent priorité, propriétaire, délai cible, échanges, résolution et clôture.

## 8.2 Données visibles par service

| Donnée | Commun | Restreint | Règle |
|---|---:|---:|---|
| Nom/contact/préférence | Oui | — | Besoin opérationnel |
| Historique des services | Résumé | Détail | Vue consolidée limitée |
| Pièce d’identité | — | Véhicule/hôtel | Accès justifié et masquage |
| Notes beauté | — | Beauté | Pas de marketing implicite |
| Projets/fichiers audio | — | Studio | Droits par projet |
| Paiements | Références | Finance | Aucun secret carte |
| Plaintes | Résumé | Équipe assignée | Accès audité |

---

# 9. Moteur commun de réservation

Le moteur commun réserve une ressource ou une capacité, mais délègue au métier la tarification, le dépôt, les buffers, documents et transitions. La table restaurant réserve une capacité ; le rendez-vous beauté combine personnel et poste ; le studio combine salle, ingénieur et équipement ; le véhicule réserve un actif unique ; l’hôtel réserve un type de chambre puis affecte éventuellement une chambre.

### Diagramme D03 — Réservation commune

```mermaid
flowchart TD
    A["Client ou agent saisit la demande"] --> B["Valider identité minimale, créneau et service"]
    B --> C{"Ressource et capacité disponibles ?"}
    C -- Non --> D["Proposer alternatives ou liste d'attente"]
    C -- Oui --> E["Créer une option avec expiration"]
    E --> F{"Acompte ou document requis ?"}
    F -- Oui --> G["Collecter l'élément requis"]
    G --> H{"Validé avant expiration ?"}
    H -- Non --> I["Expirer et libérer la ressource"]
    H -- Oui --> J["Confirmer la réservation"]
    F -- Non --> J
    J --> K["Notifier, journaliser et planifier les rappels"]
```

### Diagramme D04 — États d’une réservation

```mermaid
stateDiagram-v2
    [*] --> Option
    Option --> Confirmee: prérequis validés
    Option --> Expiree: délai dépassé
    Confirmee --> EnCours: arrivée/check-in
    Confirmee --> Annulee: annulation autorisée
    Confirmee --> NonPresentee: délai de grâce dépassé
    EnCours --> Terminee: service achevé
    EnCours --> Litige: incident
    Litige --> Terminee: résolution
    Terminee --> [*]
    Annulee --> [*]
    Expiree --> [*]
    NonPresentee --> [*]
```

### Diagramme D05 — Séquence réservation et acompte

```mermaid
sequenceDiagram
    actor Client
    participant Portail
    participant Reservation
    participant Paiement
    participant Audit
    Client->>Portail: Demande et coordonnées
    Portail->>Reservation: Vérifier ressources et placer option
    Reservation-->>Portail: Option + expiration + acompte
    Client->>Paiement: Autoriser l'acompte
    Paiement-->>Reservation: Callback signé
    Reservation->>Reservation: Confirmer de façon idempotente
    Reservation->>Audit: État, acteur, référence
    Reservation-->>Client: Confirmation ou expiration
```

**Ce que ce workflow signifie pour Le CoinParadis.** Une option ne bloque pas indéfiniment une ressource. Un callback répété ne crée pas deux paiements ni deux confirmations.

`CP-BOOK-001` Les conflits sont détectés dans une transaction atomique.  
`CP-BOOK-002` Fuseau horaire, capacité, buffers, expiration et no-show sont configurables par ressource.  
`CP-BOOK-003` Toute dérogation conserve motif et autorisation.  
`CP-BOOK-004` Une extension revérifie disponibilité, tarif, personnel et paiement.

---

# 10. Restauration

## 10.1 Règles et workflows

| ID | Déclencheur, acteurs et données | Validations, décisions et exceptions | Résultat, impacts et preuve |
|---|---|---|---|
| `WF-RES-01` Réservation/file d’attente | Client ou réception ; date, personnes, contact, préférence | Capacité, retard, doublon ; alternative si complet ; gratuité d’attente autorisée | Table/position, notification ; engagement éventuel et audit |
| `WF-RES-02` Commande sur place | Client QR/tablette ou serveur ; table, convives, articles, options/allergies | Menu actif, disponibilité, prix, autorisation de gratuité | Commande horodatée, ticket KDS, stock réservé, audit canal/acteur |
| `WF-RES-03` Commande en ligne/à emporter/livraison | Client/agent ; adresse, créneau, articles, paiement | Zone, capacité, stock, fraude paiement ; alternative ou annulation | Facture/paiement, KDS, livraison, notification et audit |
| `WF-RES-04` Modification/annulation/remise | Client ou serveur ; lignes, motif | État cuisine, paiement, seuil d’approbation ; contrepassation si payé | Delta facture/stock, notification cuisine, ancienne/nouvelle valeur |
| `WF-RES-05` Préparation et service | Cuisine ; station, recette, temps cible | Priorité explicite, rupture, allergie, reprise ; escalade du retard | États KDS, consommation réelle, alerte serveur, preuve de remise |
| `WF-RES-06` Clôture de service | Caissier/manager ; commandes, paiements, caisse, déchets | Commandes ouvertes, écarts, paiements indéterminés, double contrôle | Session clôturée, écarts, écritures, stock et journal non modifiable |

### Diagramme D06 — Commande sur place

```mermaid
flowchart TD
    A["Client scanne le QR ou utilise la tablette"] --> B["Créer ou rejoindre la session de table"]
    B --> C["Composer la commande et signaler allergies"]
    C --> D{"Articles disponibles et règles valides ?"}
    D -- Non --> E["Bloquer la ligne et proposer une alternative"]
    D -- Oui --> F["Afficher prix, taxes et délai estimé"]
    F --> G{"Confirmation client/serveur ?"}
    G -- Non --> C
    G -- Oui --> H["Envoyer au KDS et à l'imprimante"]
    H --> I["Préparer puis déclarer prêt"]
    I --> J["Alerter le serveur et servir"]
    J --> K["Émettre facture et encaisser"]
    K --> L["Clôturer commande, stock et audit"]
```

### Diagramme D07 — Commande en ligne et livraison

```mermaid
flowchart TD
    A["Client choisit livraison ou retrait"] --> B["Valider catalogue, zone et créneau"]
    B --> C{"Disponible ?"}
    C -- Non --> D["Proposer substitution, autre créneau ou abandon"]
    C -- Oui --> E["Calculer total et frais"]
    E --> F{"Paiement confirmé ?"}
    F -- Non --> G["Conserver panier, informer, ne pas produire"]
    F -- Oui --> H["Créer commande et ticket cuisine"]
    H --> I["Préparer et sceller"]
    I --> J{"Retrait ou livraison ?"}
    J -- Retrait --> K["Vérifier code et remettre"]
    J -- Livraison --> L["Affecter livreur et collecter preuve"]
    K --> M["Clôturer"]
    L --> M
```

### Diagramme D08 — Cuisine et KDS

```mermaid
flowchart LR
    subgraph Salle
        A["Commande validée"]
        H["Serveur reçoit l'alerte"]
    end
    subgraph Systeme
        B["Router par station"]
        C{"Rupture ou risque allergène ?"}
        G["Horodater prêt"]
    end
    subgraph Cuisine
        D["Accepter ticket"]
        E["Préparer selon recette"]
        F["Contrôler et déclarer prêt"]
    end
    A --> B --> C
    C -- Oui --> A
    C -- Non --> D --> E --> F --> G --> H
```

### Diagramme D09 — Clôture restaurant

```mermaid
flowchart TD
    A["Demander clôture du service"] --> B["Lister commandes et tables ouvertes"]
    B --> C{"Éléments ouverts ?"}
    C -- Oui --> D["Régler, transférer ou justifier"]
    D --> B
    C -- Non --> E["Rapprocher ventes, paiements et caisse"]
    E --> F{"Écart ou paiement indéterminé ?"}
    F -- Oui --> G["Bloquer clôture ou demander approbation"]
    F -- Non --> H["Enregistrer pertes et consommations"]
    G --> H
    H --> I["Sceller rapport et notifier la direction"]
```

### Diagramme D10 — États de commande restaurant

```mermaid
stateDiagram-v2
    [*] --> Brouillon
    Brouillon --> Validee: prix et disponibilité confirmés
    Validee --> EnPreparation: cuisine accepte
    EnPreparation --> Prete: contrôle cuisine
    Prete --> Servie: remise vérifiée
    Servie --> Cloturee: facture soldée/transférée
    Validee --> Annulee: avant préparation
    EnPreparation --> Exception: rupture/reprise
    Exception --> EnPreparation: correction acceptée
    Exception --> Annulee: autorisation
    Cloturee --> [*]
    Annulee --> [*]
```

### Diagramme D11 — Séquence commande en ligne

```mermaid
sequenceDiagram
    actor Client
    participant Web
    participant POS
    participant Pay
    participant KDS
    participant Delivery
    Client->>Web: Panier + mode de remise
    Web->>POS: Vérifier prix, stock, capacité
    POS-->>Web: Total et expiration
    Client->>Pay: Autorisation
    Pay-->>POS: Confirmation signée
    POS->>KDS: Ticket de production
    KDS-->>POS: Prête
    POS->>Delivery: Mission ou code retrait
    Delivery-->>POS: Preuve de remise
    POS-->>Client: Reçu et statut final
```

**Ce que ce workflow signifie pour Le CoinParadis.** Une commande n’atteint la cuisine qu’après validation contrôlée. Toute modification ultérieure produit une trace et un impact financier/stock cohérent.

`CP-RES-001` Un QR de table est opaque, rotatif et lié à une session active.  
`CP-RES-002` Les allergies sont visibles sans être présentées comme une garantie médicale.  
`CP-RES-003` Les recettes calculent une consommation théorique, rapprochée des consommations réelles et pertes.  
`CP-RES-004` Une réimpression de ticket porte la mention copie et est auditée.  
`CP-RES-005` Pourboires, gratuités et remises sont distincts du chiffre d’affaires normal.  
`CP-RES-006` Une charge restaurant transférée à l’hôtel exige un séjour actif et une preuve d’autorisation.

---

# 11. Esthétique et coiffure

**Statut général : recommandé et à valider.** La source confirme seulement l’existence d’une activité esthétique/coiffure, d’une caisse dédiée et d’une fiche client souhaitée.

| ID | Déclencheur, acteurs et données | Validations, décisions et exceptions | Résultat, impacts et preuve |
|---|---|---|---|
| `WF-BEA-01` Rendez-vous/walk-in | Client/réception ; service, durée, préférence | Personnel, poste, buffer ; liste d’attente si complet | Rendez-vous et rappel, aucune double affectation |
| `WF-BEA-02` Exécution | Styliste ; début, prestations, produits | Consultation utile, allergie signalée, ajout accepté | Service réalisé, produits consommés, historique restreint |
| `WF-BEA-03` Annulation/report/no-show | Client/manager ; motif et délai | Politique applicable, acompte éventuel, capacité | Ressource libérée, frais/avoir, notification et audit |
| `WF-BEA-04` Facturation/commission/plainte | Caisse/manager ; lignes, employé, règle | Paiement, remise, commission versionnée, plainte | Reçu, ledger commission, dossier SAV et audit |

### Diagramme D12 — Rendez-vous ou passage spontané

```mermaid
flowchart TD
    A["Demande client ou arrivée spontanée"] --> B["Choisir service et durée"]
    B --> C{"Personnel et poste disponibles ?"}
    C -- Non --> D["Proposer attente, autre employé ou créneau"]
    C -- Oui --> E["Créer rendez-vous ou ticket walk-in"]
    E --> F["Confirmer prix estimé et politique"]
    F --> G["Affecter le professionnel"]
    G --> H["Exécuter et déclarer produits/add-ons"]
    H --> I["Valider résultat et facturer"]
    I --> J["Calculer commission et historique"]
```

### Diagramme D13 — États du rendez-vous beauté

```mermaid
stateDiagram-v2
    [*] --> Provisoire
    Provisoire --> Confirme: prérequis satisfaits
    Confirme --> Arrive: check-in
    Arrive --> EnService: professionnel démarre
    EnService --> Termine: prestations validées
    Termine --> Facture: facture émise
    Confirme --> Annule: politique appliquée
    Confirme --> NonPresente: délai dépassé
    EnService --> Incident: arrêt/service contesté
    Incident --> Termine: résolution
    Facture --> [*]
    Annule --> [*]
    NonPresente --> [*]
```

**Ce que ce workflow signifie pour Le CoinParadis.** Le planning engage simultanément du temps employé et une capacité physique ; les commissions suivent les prestations réellement facturées, pas une saisie libre.

`CP-BEA-001` Catalogue, durée, prix, consommables, compétences et buffers sont configurables.  
`CP-BEA-002` Les notes sensibles ne sont visibles que par les personnes impliquées.  
`CP-BEA-003` La commission est un ledger calculé à partir des lignes encaissées et ajustée par contre-écriture.  
`CP-BEA-004` Les règles d’hygiène sont des checklists opérationnelles sans prétention réglementaire avant validation locale.

---

# 12. Studio de musique

| ID | Déclencheur, acteurs et données | Validations, décisions et exceptions | Résultat, impacts et preuve |
|---|---|---|---|
| `WF-STU-01` Demande/devis/acompte | Client/manager ; type, 4 h par défaut, salle, ingénieur | Disponibilité combinée, prix, acompte 30 % | Option puis réservation confirmée, contrat et reçu |
| `WF-STU-02` Check-in/session/dépassement | Ingénieur ; arrivée, participants, équipements | Grâce de 15 min, droits, overtime et conflit suivant | Temps réel, suppléments, incident matériel, audit |
| `WF-STU-03` Annulation/report | Client/manager ; date, motif | Avant 24 h, maximum deux reports ; tardif : acompte retenu | Nouvel état, règlement, notification, version politique |
| `WF-STU-04` Fichiers/révisions/livraison | Ingénieur/client ; pistes, versions, validations | Formats, malware, quota, droits, validation finale | Versions, lien expirant, preuve de livraison |
| `WF-STU-05` Incident équipement | Ingénieur/maintenance ; actif, panne, impact | Sécurité, remplacement, interruption, compensation approuvée | Actif indisponible, ordre de travail, coût et audit |

### Diagramme D14 — Réservation et session studio

```mermaid
flowchart TD
    A["Demande web, téléphone ou sur place"] --> B["Qualifier service, participants et équipements"]
    B --> C{"Salle, ingénieur et équipements disponibles ?"}
    C -- Non --> D["Proposer alternatives"]
    C -- Oui --> E["Émettre devis et contrat"]
    E --> F{"Acompte de 30 % reçu ?"}
    F -- Non --> G["Option expire selon délai"]
    F -- Oui --> H["Confirmer et rappeler"]
    H --> I["Check-in et heure de début"]
    I --> J{"Retard ou dépassement ?"}
    J -- Oui --> K["Appliquer politique ou avenant"]
    J -- Non --> L["Exécuter la session"]
    K --> L
    L --> M["Facturer solde et ouvrir projet de livraison"]
```

### Diagramme D15 — Livrables audio

```mermaid
flowchart LR
    A["Importer pistes en quarantaine"] --> B["Contrôler type, taille et malware"]
    B --> C{"Fichier valide ?"}
    C -- Non --> D["Rejeter et notifier"]
    C -- Oui --> E["Stocker version chiffrée"]
    E --> F["Mixer/masteriser et créer révision"]
    F --> G{"Client valide ?"}
    G -- Non --> H["Enregistrer commentaire et nouvelle révision"]
    H --> F
    G -- Oui --> I["Geler master et générer lien expirant"]
    I --> J["Tracer téléchargement et acceptation"]
```

### Diagramme D16 — États réservation studio

```mermaid
stateDiagram-v2
    [*] --> Demande
    Demande --> Devis
    Devis --> Option: client accepte
    Option --> Confirmee: acompte reçu
    Option --> Expiree: acompte absent
    Confirmee --> Reportee: délai autorisé et reports < 2
    Reportee --> Confirmee: nouveau créneau
    Confirmee --> EnSession: check-in
    Confirmee --> Annulee: politique appliquée
    EnSession --> Terminee
    Terminee --> [*]
    Annulee --> [*]
    Expiree --> [*]
```

### Diagramme D17 — États livrable audio

```mermaid
stateDiagram-v2
    [*] --> Collecte
    Collecte --> EnProduction: fichiers validés
    EnProduction --> EnRevision: version soumise
    EnRevision --> EnProduction: corrections demandées
    EnRevision --> Valide: acceptation client
    Valide --> Livre: master et accès publiés
    Livre --> Archive: fin de période active
    Archive --> PurgePlanifiee: politique atteinte
    PurgePlanifiee --> [*]: suppression contrôlée
```

**Ce que ce workflow signifie pour Le CoinParadis.** La réservation commerciale et la propriété des fichiers sont deux cycles distincts. Un paiement complet ne rend pas un fichier accessible à n’importe quel employé.

`CP-STU-001` Les règles 30 %, 4 h, 15 min, 24 h et deux reports sont versionnées dans l’offre/contrat.  
`CP-STU-002` Toute prolongation vérifie le créneau suivant avant facturation.  
`CP-STU-003` Les fichiers utilisent chiffrement, hash, version, sauvegarde et contrôle d’accès par projet.  
`CP-STU-004` Propriété intellectuelle, crédits, durée de conservation et nombre de révisions sont à valider contractuellement.  
`CP-STU-005` La restauration d’un projet est testée périodiquement.

---

# 13. Location de véhicules

**Statut général : recommandé et à valider.** Aucune réponse métier n’a été fournie dans la section source.

| ID | Déclencheur, acteurs et données | Validations, décisions et exceptions | Résultat, impacts et preuve |
|---|---|---|---|
| `WF-VEH-01` Demande/devis/vérification | Client/agent ; période, catégorie, conducteur, documents | Disponibilité, identité, permis, politique de risque | Devis, dossier vérifié/refus motivé, audit accès document |
| `WF-VEH-02` Réservation/contrat/caution/remise | Agent/flotte ; véhicule, tarif, caution, inspection | Paiement/caution confirmés, contrat signé, véhicule disponible | Location active, photos, km, carburant, clés/accessoires |
| `WF-VEH-03` Extension | Client/agent ; nouvelle date | Conflit réservation, assurance, paiement, maintenance | Avenant ou refus avec instruction de retour |
| `WF-VEH-04` Accident/panne/infraction | Client/flotte ; lieu, photos, tiers, urgence | Sécurité, assurance, responsabilité, véhicule de remplacement | Incident, indisponibilité, coûts provisoires et notifications |
| `WF-VEH-05` Retour/dommage/caution | Agent/flotte ; km, carburant, photos, accessoires | Comparaison avant/après, retard, dommage, double contrôle | Charges, facture, libération/retenue caution, maintenance |

### Diagramme D18 — Cycle de location

```mermaid
flowchart TD
    A["Demande client"] --> B["Rechercher disponibilité et tarifer"]
    B --> C{"Client et documents validés ?"}
    C -- Non --> D["Demander complément ou refuser avec motif"]
    C -- Oui --> E["Réserver véhicule ou catégorie"]
    E --> F{"Contrat, paiement et caution valides ?"}
    F -- Non --> G["Maintenir option ou expirer"]
    F -- Oui --> H["Inspection avant, photos, km, carburant"]
    H --> I["Remise et location active"]
    I --> J["Retour et inspection après"]
    J --> K{"Écart, retard ou dommage ?"}
    K -- Oui --> L["Évaluer, approuver charges et notifier"]
    K -- Non --> M["Libérer caution"]
    L --> N["Clôturer après règlement/litige"]
    M --> N
```

### Diagramme D19 — Incident véhicule

```mermaid
flowchart TD
    A["Accident, panne ou infraction signalé"] --> B["Protéger les personnes et collecter faits"]
    B --> C{"Urgence ou véhicule dangereux ?"}
    C -- Oui --> D["Immobiliser, assistance et escalade"]
    C -- Non --> E["Créer dossier d'incident"]
    D --> E
    E --> F["Notifier flotte, assurance et direction selon gravité"]
    F --> G{"Remplacement nécessaire et autorisé ?"}
    G -- Oui --> H["Créer inspection et nouveau contrat/avenant"]
    G -- Non --> I["Suivre réparation ou poursuite contrôlée"]
    H --> J["Évaluer coûts et responsabilités"]
    I --> J
```

### Diagramme D20 — États du véhicule

```mermaid
stateDiagram-v2
    [*] --> Disponible
    Disponible --> Reserve: réservation confirmée
    Reserve --> AttenteRemise: prérequis reçus
    AttenteRemise --> Loue: inspection et contrat signés
    Loue --> RetourInspection: véhicule rendu
    RetourInspection --> Disponible: conforme et nettoyé
    RetourInspection --> Endommage: défaut constaté
    Disponible --> Maintenance: échéance/incident
    Reserve --> Disponible: annulation
    Endommage --> Maintenance: ordre de travail
    Maintenance --> Disponible: contrôle de remise en service
    Maintenance --> HorsService: réforme/blocage
    HorsService --> [*]
```

### Diagramme D21 — États de la location

```mermaid
stateDiagram-v2
    [*] --> Devis
    Devis --> Option
    Option --> Confirmee: vérifications et paiement
    Confirmee --> Active: remise signée
    Active --> Prolongee: avenant accepté
    Prolongee --> Active
    Active --> Retournee: remise physique
    Retournee --> Inspection
    Inspection --> Soldee: conforme et payé
    Inspection --> Litige: dommage/charge contestée
    Litige --> Soldee: décision/règlement
    Confirmee --> Annulee: politique appliquée
    Soldee --> [*]
    Annulee --> [*]
```

**Ce que ce workflow signifie pour Le CoinParadis.** Le véhicule et le contrat ont des états séparés. Un véhicule retourné n’est pas disponible avant inspection et éventuelle maintenance.

`CP-VEH-001` Chaque inspection avant/après conserve photos horodatées, auteur, km, carburant et accessoires.  
`CP-VEH-002` La caution est un passif distinct du revenu et fait l’objet d’un ledger.  
`CP-VEH-003` Permis, assurance, contrôle technique et pièces ont échéance et accès restreint.  
`CP-VEH-004` La télématique est désactivée tant que finalité, information, accès et conservation ne sont pas validés.  
`CP-VEH-005` Un véhicule en maintenance, endommagé ou hors service ne peut pas être affecté.

---

# 14. Hôtellerie

**Statut général : recommandé et à valider.** Aucun processus hôtelier confirmé n’apparaît dans la source ; la mention de « suites juniors » dans la section studio ne suffit pas à confirmer un modèle PMS.

| ID | Déclencheur, acteurs et données | Validations, décisions et exceptions | Résultat, impacts et preuve |
|---|---|---|---|
| `WF-HOT-01` Réservation/walk-in | Client/réception ; dates, personnes, type, tarif | Disponibilité, identité minimale, garantie, overbooking interdit | Réservation/type de chambre, confirmation, dépôt éventuel |
| `WF-HOT-02` Check-in/affectation | Réception ; identité, occupants, chambre | Chambre propre/inspectée, paiement/dépôt, restrictions | Séjour actif, clé/accès, journal des occupants |
| `WF-HOT-03` Séjour/transfert/extension | Client/réception ; demandes, dates, chambre | Disponibilité, état chambre, tarif et paiement | Avenant, nouvelle chambre, housekeeping et audit |
| `WF-HOT-04` Services et charge chambre | Restaurant/beauté/hôtel ; séjour, signature/code | Séjour actif, plafond, autorisation du titulaire | Ligne folio, centre de revenu, preuve et notification |
| `WF-HOT-05` Checkout/inspection/nettoyage | Réception/housekeeping ; folio, chambre, minibar | Charges ouvertes, paiement, inspection, dommages | Facture, départ, chambre sale puis nettoyée/inspectée |

### Diagramme D22 — Parcours hôtelier

```mermaid
flowchart TD
    A["Réservation ou arrivée spontanée"] --> B["Vérifier disponibilité, tarif et identité"]
    B --> C{"Chambre propre et inspectée disponible ?"}
    C -- Non --> D["Proposer autre type/date ou escalader"]
    C -- Oui --> E["Garantie, dépôt et affectation"]
    E --> F["Check-in et séjour actif"]
    F --> G["Ajouter services autorisés au folio"]
    G --> H{"Extension ou transfert ?"}
    H -- Oui --> I["Revérifier disponibilité, tarif et chambre"]
    I --> F
    H -- Non --> J["Préparer checkout et facture consolidée"]
    J --> K["Encaisser et enregistrer départ"]
    K --> L["Marquer sale, nettoyer, inspecter, libérer"]
```

### Diagramme D23 — Rotation de chambre

```mermaid
flowchart LR
    A["Checkout enregistré"] --> B["Chambre sale"]
    B --> C["Affecter housekeeping"]
    C --> D["Nettoyer et relever consommables/dommages"]
    D --> E{"Défaut ou maintenance ?"}
    E -- Oui --> F["Bloquer et créer ordre de maintenance"]
    E -- Non --> G["Inspection housekeeping/superviseur"]
    F --> H["Réparer et réinspecter"]
    H --> G
    G --> I["Chambre disponible propre"]
```

### Diagramme D24 — États de la chambre

```mermaid
stateDiagram-v2
    [*] --> DisponiblePropre
    DisponiblePropre --> Reservee: affectation anticipée
    Reservee --> Occupee: check-in
    DisponiblePropre --> Occupee: walk-in
    Occupee --> DepartEnCours: checkout lancé
    DepartEnCours --> Sale: départ enregistré
    Sale --> Nettoyage
    Nettoyage --> Inspection
    Inspection --> DisponiblePropre: conforme
    Inspection --> Maintenance: défaut
    DisponiblePropre --> Maintenance: panne préventive/corrective
    Maintenance --> Inspection: réparation terminée
    Maintenance --> HorsService: blocage prolongé
    HorsService --> Inspection: remise en service
```

### Diagramme D25 — États du séjour

```mermaid
stateDiagram-v2
    [*] --> Reserve
    Reserve --> Enregistre: arrivée vérifiée
    Enregistre --> Actif: chambre remise
    Actif --> Transfere: changement de chambre
    Transfere --> Actif
    Actif --> Checkout: départ demandé
    Checkout --> Solde: folio payé/autorisé
    Checkout --> Litige: charge contestée
    Litige --> Solde: résolution
    Reserve --> Annule
    Reserve --> NonPresente
    Solde --> [*]
    Annule --> [*]
    NonPresente --> [*]
```

**Ce que ce workflow signifie pour Le CoinParadis.** Une chambre n’est vendable qu’après nettoyage et inspection. Le folio du séjour consolide les services sans effacer leur origine.

`CP-HOT-001` Types, chambres, capacités, tarifs, restrictions et inventaire sont versionnés.  
`CP-HOT-002` Aucun check-in n’est possible dans une chambre sale, en maintenance ou hors service.  
`CP-HOT-003` Une charge interservice conserve service source, auteur, preuve et taxes.  
`CP-HOT-004` Identités des occupants et durées de conservation nécessitent validation juridique locale.  
`CP-HOT-005` Minibar et consommables génèrent des mouvements de stock traçables.

---

# 15. Parcours interservices

| ID | Parcours | Autorisation et données échangées | Traitement financier et audit |
|---|---|---|---|
| `WF-XSV-01` Restaurant vers chambre | Séjour actif, nom/code/signature, plafond | Ligne du folio avec facture restaurant source ; contrepassation liée |
| `WF-XSV-02` Hôtel vers beauté | Client et créneau ; seules préférences utiles sont partagées | Facture immédiate ou charge chambre autorisée ; historique cloisonné |
| `WF-XSV-03` Hôtel vers véhicule | Contact et dates ; pièces restent dans le dossier location | Devis/contrat location séparés ; charge chambre seulement si politique validée |

### Diagramme D26 — Orchestration interservices

```mermaid
flowchart TD
    A["Client identifié dans un service source"] --> B["Demande un service destination"]
    B --> C["Partager identifiant et données minimales"]
    C --> D{"Consentement/autorisation et disponibilité ?"}
    D -- Non --> E["Refuser ou proposer parcours autonome"]
    D -- Oui --> F["Créer réservation/commande destination"]
    F --> G{"Paiement direct ou compte hôtel ?"}
    G -- Direct --> H["Encaisser dans la caisse destination"]
    G -- Hôtel --> I["Vérifier séjour, plafond et preuve"]
    I --> J["Inscrire au folio avec origine"]
    H --> K["Consolider reporting sans fusionner les dossiers sensibles"]
    J --> K
```

### Diagramme D27 — Séquence charge restaurant sur chambre

```mermaid
sequenceDiagram
    actor Client
    participant Restaurant
    participant Hotel
    participant Billing
    participant Audit
    Client->>Restaurant: Demande charge sur chambre
    Restaurant->>Hotel: Vérifier séjour, titulaire, plafond
    Hotel-->>Restaurant: Autorisation limitée et expirante
    Restaurant->>Billing: Finaliser facture source
    Billing->>Hotel: Ajouter ligne au folio avec référence
    Hotel-->>Client: Confirmer la charge
    Billing->>Audit: Origine, acteur, montant, preuve
```

**Ce que ce workflow signifie pour Le CoinParadis.** La consolidation commerciale n’autorise pas une consultation générale des pièces d’identité, notes privées ou fichiers du client.

`CP-XSV-001` Toute opération interservice conserve source, destination, finalité, autorisation et identifiants corrélés.  
`CP-XSV-002` Une annulation dans le service source déclenche une correction liée dans le folio, jamais une suppression.  
`CP-XSV-003` Le portefeuille partagé éventuel est différé jusqu’à validation comptable, réglementaire et antifraude.

---

# 16. Facturation, paiements et caisse

## 16.1 Modèle financier

Une vente crée des documents commerciaux immuables par version. Le devis n’est pas une facture ; l’acompte est rattaché à une obligation ; la caution est un passif ; le paiement règle une créance ; le remboursement est une nouvelle transaction liée. La monnaie fonctionnelle, les taxes, l’arrondi et les formats fiscaux restent à valider.

| ID | Workflow transverse | Données et contrôles | Résultat |
|---|---|---|---|
| `WF-FIN-01` Devis/facture/encaissement | Lignes, taxes versionnées, devise, client, idempotence | Facture, paiement et reçu reliés |
| `WF-FIN-02` Paiement partiel/mixte | Allocation par moyen, références fournisseur, solde | Plusieurs paiements, un solde explicite |
| `WF-FIN-03` Annulation/remboursement/avoir | Motif, transaction source, approbation, montant maximal | Contre-écriture, jamais modification du paiement original |
| `WF-FIN-04` Ouverture/clôture de caisse | Fonds initial, caissier, comptage aveugle, ventes | Rapport scellé et écart approuvé |
| `WF-FIN-05` Dépense | Demandeur, catégorie, preuve, budget, approbateur | Sortie de caisse/banque liée et exportable |

### Diagramme D28 — Facturation et contrôle du paiement

```mermaid
flowchart TD
    A["Événement facturable"] --> B["Construire lignes, taxes et devise"]
    B --> C{"Prix et dérogations autorisés ?"}
    C -- Non --> D["Demander correction ou approbation"]
    C -- Oui --> E["Émettre facture numérotée"]
    D --> E
    E --> F["Choisir moyens de paiement"]
    F --> G{"Total confirmé par les fournisseurs ?"}
    G -- Non --> H["Marquer partiel, échoué ou indéterminé"]
    H --> I["Réconcilier avant nouvelle tentative risquée"]
    G -- Oui --> J["Allouer paiements et émettre reçu"]
    J --> K["Écrire caisse, comptabilité et audit"]
```

### Diagramme D29 — États d’une facture

```mermaid
stateDiagram-v2
    [*] --> Brouillon
    Brouillon --> Emise: validation et numérotation
    Emise --> PartiellementPayee: allocation partielle
    Emise --> Payee: allocation complète
    PartiellementPayee --> Payee: solde réglé
    Emise --> Annulee: règle autorisée
    Payee --> Creditee: avoir/remboursement lié
    Creditee --> PartiellementCreditee: montant inférieur
    Creditee --> TotalementCreditee: totalité
    Payee --> [*]
    Annulee --> [*]
```

### Diagramme D30 — Ouverture et clôture de caisse

```mermaid
flowchart TD
    A["Caissier demande ouverture"] --> B["Compter fonds initial et identifier tiroir"]
    B --> C["Enregistrer ventes, paiements, entrées et sorties"]
    C --> D["Demander clôture"]
    D --> E["Comptage final aveugle"]
    E --> F["Calculer attendu par moyen"]
    F --> G{"Écart ?"}
    G -- Non --> H["Clôturer et sceller le rapport"]
    G -- Oui --> I["Saisir motif et demander approbation distincte"]
    I --> J{"Approuvé ?"}
    J -- Non --> K["Escalader et maintenir la session en exception"]
    J -- Oui --> H
```

### Diagramme D31 — États d’un paiement

```mermaid
stateDiagram-v2
    [*] --> Initie
    Initie --> EnAttente: demande fournisseur envoyée
    EnAttente --> Confirme: preuve authentifiée
    EnAttente --> Echoue: rejet explicite
    EnAttente --> Indetermine: timeout/réseau
    Indetermine --> Confirme: rapprochement positif
    Indetermine --> Echoue: rapprochement négatif
    Confirme --> PartiellementRembourse: remboursement partiel
    Confirme --> Rembourse: remboursement total
    PartiellementRembourse --> Rembourse
    Echoue --> [*]
    Rembourse --> [*]
```

### Diagramme D32 — Séquence de paiement

```mermaid
sequenceDiagram
    actor Caissier
    participant POS
    participant Provider
    participant Ledger
    participant Audit
    Caissier->>POS: Encaisser facture et moyen
    POS->>POS: Créer tentative idempotente
    POS->>Provider: Autoriser montant/devise
    alt Réponse synchrone confirmée
        Provider-->>POS: Référence confirmée
    else Timeout
        Provider-->>POS: Statut inconnu
        POS->>Provider: Interroger/réconcilier
        Provider-->>POS: Statut final
    end
    POS->>Ledger: Allouer paiement à la facture
    POS->>Audit: Tentative, résultat, acteur, appareil
    POS-->>Caissier: Reçu ou instruction de reprise
```

### Diagramme D33 — Séquence de remboursement

```mermaid
sequenceDiagram
    actor Initiateur
    actor Approbateur
    participant POS
    participant Provider
    participant Audit
    Initiateur->>POS: Demande + motif + preuve
    POS->>POS: Vérifier montant remboursable et séparation
    POS-->>Approbateur: Demande d'approbation
    Approbateur->>POS: Approuver ou refuser
    alt Approuvé
        POS->>Provider: Rembourser avec clé idempotente
        Provider-->>POS: Référence/statut
        POS->>Audit: Avant/après et décision
    else Refusé
        POS->>Audit: Refus motivé
    end
```

### Diagramme D34 — États d’un remboursement

```mermaid
stateDiagram-v2
    [*] --> Demande
    Demande --> EnApprobation: contrôles préalables valides
    EnApprobation --> Refuse: décision motivée
    EnApprobation --> Autorise: approbateur distinct
    Autorise --> EnTraitement: envoyé au fournisseur
    EnTraitement --> Confirme: référence reçue
    EnTraitement --> Indetermine: timeout
    Indetermine --> Confirme: rapprochement
    Indetermine --> Echec: absence de débit fournisseur
    Confirme --> [*]
    Refuse --> [*]
    Echec --> [*]
```

**Ce que ce workflow signifie pour Le CoinParadis.** Un timeout n’autorise jamais un second débit immédiat sans vérification. Une caisse clôturée ne peut être rouverte par la personne qui l’a clôturée sans approbation distincte.

`CP-FIN-001` Les numéros de facture/reçu sont uniques selon la règle fiscale validée.  
`CP-FIN-002` Aucun numéro complet de carte, CVV ou PIN n’est stocké ni journalisé.  
`CP-FIN-003` Toute tentative conserve montant, devise, fournisseur, référence et statut.  
`CP-FIN-004` Les remboursements cumulés ne dépassent jamais le montant encaissé éligible.  
`CP-FIN-005` Le comptage de clôture est aveugle avant affichage du montant attendu.  
`CP-FIN-006` Les exports comptables sont reproductibles, versionnés et rapprochés.

---

# 17. Stocks, achats et fournisseurs

## 17.1 Périmètre

Les stocks couvrent ingrédients et boissons, produits beauté, consommables hôtel, nettoyage, accessoires studio, pièces véhicule et fournitures. Chaque article possède unité de base, conversions contrôlées, lots/échéances si pertinent, emplacements et valorisation proposée à valider.

| ID | Workflow transverse | Contrôles | Résultat |
|---|---|---|---|
| `WF-INV-01` Besoin et demande d’achat | Seuil, prévision, demandeur, budget | Demande approuvée ou refusée |
| `WF-INV-02` Commande fournisseur | Fournisseur approuvé, prix, délai, conditions | Bon de commande versionné |
| `WF-INV-03` Réception | Commande, quantité, qualité, lot, double validation | Stock disponible/quarantaine et dette fournisseur |
| `WF-INV-04` Consommation/transfert | Source, destination, recette/service/ordre | Mouvement relié à l’usage réel |
| `WF-INV-05` Inventaire/ajustement/perte | Comptage aveugle, motif, preuve, seuil | Écart approuvé, alerte fraude et ledger |

### Diagramme D35 — Approvisionnement et stock

```mermaid
flowchart TD
    A["Seuil, prévision ou demande métier"] --> B["Créer demande d'achat"]
    B --> C{"Budget et approbation valides ?"}
    C -- Non --> D["Refuser ou retourner pour correction"]
    C -- Oui --> E["Comparer fournisseur/prix/délai"]
    E --> F["Émettre bon de commande"]
    F --> G["Recevoir et compter sans modifier la commande"]
    G --> H{"Quantité et qualité conformes ?"}
    H -- Non --> I["Quarantaine, écart ou retour fournisseur"]
    H -- Oui --> J["Mettre en stock et enregistrer le lot"]
    J --> K["Consommer, transférer ou réserver"]
    K --> L["Inventorier et rapprocher"]
    L --> M{"Écart ?"}
    M -- Oui --> N["Justifier et faire approuver l'ajustement"]
    M -- Non --> O["Clôturer le comptage"]
```

### Diagramme D36 — États d’un achat

```mermaid
stateDiagram-v2
    [*] --> Demande
    Demande --> Approuvee: budget et approbateur
    Demande --> Refusee
    Approuvee --> Commandee: bon transmis
    Commandee --> PartiellementRecue: réception partielle
    Commandee --> Recue: réception complète
    PartiellementRecue --> Recue
    Recue --> Rapprochee: commande/réception/facture
    Commandee --> Annulee: autorisation
    Rapprochee --> Cloturee
    Cloturee --> [*]
    Refusee --> [*]
    Annulee --> [*]
```

**Ce que ce workflow signifie pour Le CoinParadis.** Acheter, recevoir et payer sont trois actes séparés. La priorité « premier périmé, premier sorti » (FEFO) est appliquée quand les dates sont pertinentes.

`CP-INV-001` Tout changement de quantité passe par un `StockMovement` immuable.  
`CP-INV-002` Les unités et conversions sont versionnées et refusent les valeurs incohérentes.  
`CP-INV-003` La réception compare commande, reçu et facture avant paiement.  
`CP-INV-004` Les produits rejetés ou périmés sont en quarantaine avant retour/destruction.  
`CP-INV-005` Les inventaires hebdomadaires confirmés pour le restaurant restent configurables par catégorie.  
`CP-INV-006` Les ajustements inhabituels déclenchent une alerte.

---

# 18. Actifs, équipements et maintenance

Un actif possède identifiant, catégorie, propriétaire, site, emplacement, responsable, état, documents, garanties, plan préventif, historique, compteur éventuel et coût. Véhicules, équipements de cuisine, studio, beauté, hôtel et informatique utilisent le même registre, avec extensions métier.

| ID | Workflow transverse | Données et décisions | Résultat |
|---|---|---|---|
| `WF-AST-01` Enregistrement/affectation | Série, site, valeur, responsable, documents | Actif identifiable et inventoriable |
| `WF-AST-02` Maintenance préventive | Calendrier/compteur, criticité, disponibilité | Ordre planifié et ressource bloquée si nécessaire |
| `WF-AST-03` Panne/correctif/remise en service | Symptômes, sécurité, diagnostic, pièces, test | Historique coût/arrêt et validation de remise en service |

### Diagramme D37 — États d’une demande de maintenance

```mermaid
stateDiagram-v2
    [*] --> Signalee
    Signalee --> Qualifiee: criticité et actif confirmés
    Qualifiee --> Planifiee: technicien/créneau affectés
    Planifiee --> EnCours
    EnCours --> AttentePiece
    AttentePiece --> EnCours: pièce reçue
    EnCours --> ATester: intervention terminée
    ATester --> Cloturee: contrôle réussi
    ATester --> EnCours: échec du test
    Qualifiee --> Annulee: doublon/non justifiée
    Cloturee --> [*]
    Annulee --> [*]
```

`CP-AST-001` Un actif critique en panne devient indisponible dans le moteur de réservation.  
`CP-AST-002` La remise en service exige un test et, pour les actifs à risque, un contrôleur distinct.  
`CP-AST-003` Les pièces consommées créent des mouvements de stock liés à l’ordre.

---

# 19. Identité, accès et cybersécurité

## 19.1 Modèle d’accès

Le contrôle combine RBAC (rôle), ABAC (site, activité, horaire, propriétaire, état, sensibilité) et approbation. Les comptes sont nominatifs ; les comptes partagés sont interdits sauf mécanisme de terminal explicitement attribuable. Les comptes de service n’ont pas de connexion interactive.

### Diagramme D38 — Cycle de vie des accès

```mermaid
flowchart TD
    A["Embauche, mutation ou besoin temporaire"] --> B["Manager demande rôle, site et durée"]
    B --> C{"Propriétaire métier approuve ?"}
    C -- Non --> D["Refuser et conserver la preuve"]
    C -- Oui --> E["Admin provisionne sans élargir le périmètre"]
    E --> F["Utilisateur active MFA et accepte les règles"]
    F --> G["Contrôle périodique des accès"]
    G --> H{"Mutation, inactivité ou départ ?"}
    H -- Mutation --> B
    H -- Départ --> I["Révoquer sessions, facteurs, clés et délégations"]
    H -- Non --> G
    I --> J["Vérifier transfert de propriété et journaliser"]
```

**Ce que ce workflow signifie pour Le CoinParadis.** L’administrateur exécute une décision d’accès mais ne s’accorde pas lui-même des pouvoirs commerciaux.

## 19.2 Contrôles de sécurité

| ID | Contrôle | Application |
|---|---|---|
| `CTRL-SEC-001` | MFA | Obligatoire pour comptes privilégiés, financiers et accès distant |
| `CTRL-SEC-002` | Authentification résistante au phishing | Recommandée pour administrateurs et direction |
| `CTRL-SEC-003` | Mots de passe | Longs, filtrés contre mots compromis, sans rotation arbitraire sauf risque |
| `CTRL-SEC-004` | Sessions | Cookies sécurisés, rotation, expiration selon risque, révocation centralisée |
| `CTRL-SEC-005` | Autorisation | Contrôle serveur sur chaque action et objet ; refus par défaut |
| `CTRL-SEC-006` | Chiffrement | TLS en transit, chiffrement stockage/sauvegardes, clés séparées |
| `CTRL-SEC-007` | Secrets | Coffre dédié, rotation, aucun secret dans code ou journaux |
| `CTRL-SEC-008` | API | Validation de schéma, limites, idempotence, anti-rejeu, erreurs sobres |
| `CTRL-SEC-009` | Fichiers | Liste de types, taille, nom opaque, quarantaine, analyse malware, stockage hors webroot |
| `CTRL-SEC-010` | Base | Comptes de service minimaux, segmentation, sauvegarde, chiffrement, audit admin |
| `CTRL-SEC-011` | Environnements | Développement/test/production séparés ; aucune donnée réelle non masquée en test |
| `CTRL-SEC-012` | Production | Accès juste-à-temps, MFA, approbation, enregistrement et alerte |
| `CTRL-SEC-013` | Vulnérabilités | Inventaire composants, correctifs, scans et tests avant mise en production |
| `CTRL-SEC-014` | Réseau/site | Séparer clients, caisses/KDS, caméras/IoT et administration |
| `CTRL-SEC-015` | Sauvegardes | Chiffrées, copie isolée/immuable, restauration testée |
| `CTRL-SEC-016` | Appareils | Inventaire, verrouillage, chiffrement, mises à jour et effacement distant si possible |
| `CTRL-SEC-017` | Paiement | Redirection/tokenisation par prestataire ; aucune donnée d’authentification carte stockée |
| `CTRL-SEC-018` | Détection | Alertes sur échecs, élévations, exports, prix, remboursements et arrêt des logs |

## 19.3 Sécurité du développement et exploitation

La vérification technique s’inspire d’OWASP ASVS 5.0. La gouvernance, l’identification, la protection, la détection, la réponse et la reprise s’alignent sur NIST CSF 2.0. L’authentification suit les principes de NIST SP 800-63-4. PCI DSS 4.0.1 s’applique selon le périmètre réel du traitement carte ; ce document ne prétend pas démontrer la conformité.

`CP-SEC-001` Les opérations privilégiées sont interdites depuis un appareil non conforme.  
`CP-SEC-002` Les réponses API ne révèlent ni pile technique ni existence d’un autre client.  
`CP-SEC-003` Toute dépendance tierce possède propriétaire, version, criticité et plan de mise à jour.  
`CP-SEC-004` Un plan d’incident désigne décideur, communication, conservation de preuve et critères d’escalade.

---

# 20. Fraude, contrôle interne et audit

## 20.1 Analyse des risques

| Risque/scénario | Capacité exploitée | Contrôle préventif | Détection et preuve | Escalade |
|---|---|---|---|---|
| Fausse remise/gratuité | Modifier une ligne | `CTRL-FRD-001` seuil + approbateur distinct | Comparatif employé/service/client | Manager puis audit |
| Suppression de vente | Annuler après encaissement | `CTRL-FRD-002` contrepassation seulement | Chaîne facture-paiement-avoir | Finance immédiate |
| Espèces sous-déclarées | Manipuler comptage | `CTRL-FRD-003` fonds, comptage aveugle, écarts | Rapport de caisse scellé | Finance/direction |
| Faux remboursement | Initier et approuver | `CTRL-FRD-004` quatre yeux + plafond source | Référence fournisseur et bénéficiaire | Alerte temps réel |
| Faux fournisseur | Créer puis payer | `CTRL-FRD-005` validation fournisseur séparée | Changements coordonnées + doublons | Finance/direction |
| Vol de stock | Ajuster/perte fictive | `CTRL-FRD-006` droits distincts et comptage | Variance, fréquence, caméra si légale | Stock/audit |
| Commande restaurant non enregistrée | Servir hors POS | `CTRL-FRD-007` KDS uniquement depuis commande valide | Écart production/ventes/stock | Manager restaurant |
| Séjour gratuit | Affecter chambre hors PMS | `CTRL-FRD-008` accès/clé lié à séjour actif | Chambre occupée sans folio | Direction |
| Véhicule loué hors système | Remettre clés sans contrat | `CTRL-FRD-009` checklist et contrôle sortie | GPS/portail/inspection selon légalité | Flotte/direction |
| Kilométrage manipulé | Modifier relevé | `CTRL-FRD-010` photos et double lecture | Comparaison historiques | Flotte |
| Caution détournée | Confondre revenu/passif | `CTRL-FRD-011` ledger caution séparé | Cautions anciennes/non libérées | Finance |
| Beauté hors facture | Exécuter sans ticket | `CTRL-FRD-012` check-in et clôture prestation | Planning vs ventes/produits | Manager beauté |
| Studio prolongé non facturé | Modifier temps | `CTRL-FRD-013` horodatage et avenant | Occupation vs facture | Studio/finance |
| Export massif client | Abuser d’un accès | `CTRL-FRD-014` export restreint et filigrané | Volume, heure, appareil | Sécurité immédiate |
| Modification de droits | Compte admin compromis | `CTRL-FRD-015` approbation + MFA | Ancien/nouveau droit, session | Sécurité/direction |

## 20.2 Événement d’audit

Chaque `AuditEvent` contient : identifiant immuable, horodatage serveur, acteur humain/service, session/appareil, action, résultat, entité/type/ID, version précédente et nouvelle ou diff masqué, motif, approbation, corrélation, référence financière et niveau de risque. Les secrets, mots de passe, CVV, clés, contenu audio et pièces non masquées sont exclus.

| ID | Contrôle d’audit | Exigence |
|---|---|---|
| `CTRL-AUD-001` | Append-oriented | Utilisateur ordinaire sans droit de modification/suppression |
| `CTRL-AUD-002` | Intégrité | Chaînage/hash ou service immuable, horodatage fiable |
| `CTRL-AUD-003` | Accès aux logs | Lecture restreinte ; consultation elle-même journalisée |
| `CTRL-AUD-004` | Corrélation | Identifiant commun entre UI, API, paiement et métier |
| `CTRL-AUD-005` | Surveillance | Alerte sur activité anormale, export, privilège, fraude |
| `CTRL-AUD-006` | Disponibilité | Détection d’arrêt ou retard de collecte |
| `CTRL-AUD-007` | Minimisation | Masquage et conservation selon finalité validée |
| `CTRL-AUD-008` | Export probant | Paquet signé/horodaté, filtre et demandeur tracés |

Événements sous surveillance renforcée : connexions anormales, MFA réinitialisée, droits élevés, export massif, fournisseur/coordonnées bancaires modifiés, prix/taxe changés, remise/gratuité, annulation après production, remboursement, caisse rouverte, écart de caisse, stock ajusté, pièce d’identité/audio consulté, sauvegarde/restauration et accès de support.

---

# 21. Architecture des données, confidentialité et conservation

## 21.1 Domaines conceptuels

### Diagramme D39 — Modèle de classes métier

```mermaid
classDiagram
    direction LR
    class Customer
    class Employee
    class Role
    class Resource
    class Reservation
    class Order
    class Invoice
    class Payment
    class Refund
    class CashSession
    class Product
    class StockMovement
    class Supplier
    class PurchaseOrder
    class Asset
    class MaintenanceRequest
    class ServiceCase
    class AuditEvent
    Customer --> Reservation
    Resource --> Reservation
    Customer --> Order
    Order --> Invoice
    Invoice --> Payment
    Payment --> Refund
    CashSession --> Payment
    Product --> StockMovement
    Supplier --> PurchaseOrder
    PurchaseOrder --> StockMovement
    Asset --> MaintenanceRequest
    Employee --> Role
    Customer --> ServiceCase
    AuditEvent --> Customer
```

### Diagramme D40 — Relations de données principales

```mermaid
erDiagram
    CUSTOMER ||--o{ RESERVATION : effectue
    RESOURCE ||--o{ RESERVATION : alloue
    RESERVATION o|--o| ORDER : genere
    ORDER ||--|{ ORDER_ITEM : contient
    ORDER ||--o{ INVOICE : facture
    INVOICE ||--o{ PAYMENT_ALLOCATION : recoit
    PAYMENT ||--|{ PAYMENT_ALLOCATION : alloue
    PAYMENT ||--o{ REFUND : rembourse
    CASH_SESSION ||--o{ PAYMENT : collecte
    PRODUCT ||--o{ STOCK_MOVEMENT : mouvemente
    PURCHASE_ORDER ||--o{ RECEIPT : donne_lieu
    RECEIPT ||--o{ STOCK_MOVEMENT : cree
    ASSET ||--o{ MAINTENANCE_REQUEST : concerne
    USER ||--o{ AUDIT_EVENT : provoque
    CUSTOMER ||--o{ CONSENT_RECORD : accorde
```

**Ce que ces modèles signifient pour Le CoinParadis.** Ils définissent les responsabilités et relations, pas un schéma physique définitif. Les extensions véhicule, hôtel, beauté et studio référencent le cœur commun sans dupliquer le client ou le paiement.

## 21.2 Qualité, propriété et cycle de vie

| Domaine | Propriétaire métier proposé | Qualité attendue | Classification |
|---|---|---|---|
| Client/contact/consentement | Responsable CRM | Dédupliqué, vérifié, finalité connue | Personnel |
| Catalogue/prix/taxes | Manager métier + finance | Versionné, dates d’effet | Interne |
| Réservation/ressource | Manager métier | Pas de conflit, état valide | Interne/personnel |
| Facture/paiement/caisse | Finance | Réconcilié, immuable | Financier sensible |
| Identité/permis/séjour | Responsable véhicule/hôtel | Nécessaire, exact, accès limité | Très sensible |
| Audio/photo/document | Propriétaire du dossier | Hash, version, droits | Confidentiel |
| Stock/achat/actif | Stock/achats | Unités cohérentes, mouvement complet | Interne |
| Audit/sécurité | Sécurité/audit | Horodaté, intègre, minimisé | Sécurité sensible |

## 21.3 Confidentialité et conservation

Pour chaque catégorie, la politique enregistrera finalité, base/autorisation, accès, durée active, archivage, déclencheur de suppression/anonymisation, sauvegardes et exceptions de litige. Aucune durée légale chiffrée n’est fixée sans pays et avis compétent.

`CP-DATA-001` La collecte est limitée aux données nécessaires au service ou contrôle identifié.  
`CP-DATA-002` Les pièces d’identité sont masquées par défaut et leur consultation détaillée est auditée.  
`CP-DATA-003` Une demande d’accès/export exclut les données de tiers et secrets internes.  
`CP-DATA-004` L’anonymisation conserve l’intégrité financière tout en supprimant les identifiants non nécessaires.  
`CP-DATA-005` Une purge logique doit inclure objets, index, caches et expiration des sauvegardes selon politique.  
`CP-DATA-006` Les données de production ne sont pas copiées en test sans masquage irréversible.

---

# 22. Notifications, documents, API et intégrations

## 22.1 Notifications

| Événement | Destinataire | Canal proposé | Condition |
|---|---|---|---|
| Confirmation/modification/annulation | Client | In-app, email, SMS selon préférence | Transactionnel, preuve d’envoi |
| Rappel rendez-vous/session/retour/checkout | Client et équipe | In-app/SMS/email | Fenêtre configurable |
| Commande prête/appel de table | Serveur/livreur | KDS, terminal, dispositif local | Accusé de réception |
| Paiement/facture/remboursement | Client/finance | Reçu électronique/in-app | Référence et statut final |
| Stock bas/péremption/maintenance | Responsable | In-app/email | Seuil et anti-duplication |
| Approbation/écart/suspicion | Approbateur/audit | In-app + canal urgent | Gravité et escalade |
| Promotion/enquête | Client consentant | Canal marketing | Consentement révocable |

WhatsApp n’est activé qu’après validation du fournisseur, des conditions, de la protection des données et du consentement. Les messages ne contiennent jamais pièce d’identité, secret, détails carte ou lien permanent vers un fichier sensible.

## 22.2 Documents

Tickets, factures, reçus, avoirs, devis, contrats, bons de commande, rapports de caisse, inspections et feuilles de session sont générés depuis des données versionnées. Chaque document conserve modèle, langue, auteur, date, version, hash et relation à l’entité. Une copie porte un indicateur de réédition.

## 22.3 API et événements

- Ressources nommées, versionnement explicite et OpenAPI lors de la conception détaillée.
- Autorisation objet par objet, pagination, filtres bornés et limites de volume.
- Webhooks signés, horodatés, anti-rejeu, idempotents et rejouables.
- Commandes et événements distincts : une commande peut échouer ; un événement décrit un fait déjà accepté.
- Schémas compatibles et file de quarantaine pour événements non traitables.

### Diagramme D41 — Intégrations externes

```mermaid
sequenceDiagram
    participant Domain as Module métier
    participant Outbox as Outbox transactionnelle
    participant Worker as Worker d'intégration
    participant External as Service externe
    participant Audit
    Domain->>Outbox: Enregistrer transaction + événement
    Outbox-->>Domain: Commit atomique
    Worker->>Outbox: Lire événement non traité
    Worker->>External: Appel signé avec idempotency key
    alt Succès
        External-->>Worker: Référence confirmée
        Worker->>Outbox: Marquer traité
    else Échec temporaire
        External-->>Worker: Timeout/erreur
        Worker->>Outbox: Retry borné avec backoff
    else Échec permanent
        Worker->>Outbox: Quarantaine et alerte
    end
    Worker->>Audit: Tentative et résultat
```

**Ce que ce workflow signifie pour Le CoinParadis.** Une panne externe ne fait pas perdre l’action interne ; le système sait ce qui doit être rejoué et évite les doublons.

`CP-INT-001` Chaque intégration possède propriétaire, contrat, SLA proposé, secrets, supervision et procédure manuelle.  
`CP-INT-002` Les callbacks financiers sont authentifiés et rapprochés avant changement d’état.  
`CP-INT-003` L’export comptable contient totaux de contrôle et rapport d’erreurs.  
`CP-INT-004` Les adaptateurs d’imprimante/KDS ne reçoivent que les données nécessaires.

---

# 23. Rapports et tableaux de bord

| Audience | Indicateurs proposés | Fréquence et restrictions |
|---|---|---|
| Direction | CA net par activité, paiements, marge indicative, occupation, créances, remboursements, remises, pertes | Quotidien/hebdo/mensuel ; agrégé |
| Finance | Factures, taxes configurées, paiements, cautions, rapprochements, caisses, dépenses | Quotidien ; export contrôlé |
| Restaurant | Commandes, ticket moyen, temps KDS, annulations, ruptures, déchets | Temps réel/jour |
| Beauté | Occupation, no-shows, ventes, consommables, commissions | Jour/semaine |
| Studio | Occupation salle/ingénieur, acomptes, overtime, projets en attente | Jour/semaine |
| Flotte | Utilisation, disponibilité, km, dommages, maintenance, cautions | Temps réel/semaine |
| Hôtel | Occupation, tarif moyen, revenu chambre/services, chambres sales/maintenance | Temps réel/jour |
| Stock/achats | Couverture, seuils, péremption, variance, commandes, délais fournisseur | Jour/semaine |
| Sécurité/audit | Connexions, privilèges, exports, remboursements, remises, ajustements, actions hors horaires | Temps réel/périodique |

Les rapports distinguent montant brut, remises, taxes, net, remboursements, cautions et pourboires. Toute métrique comporte définition, formule, grain, fuseau, source, propriétaire et règles d’exclusion. Les exports sensibles sont filigranés ou identifiés, limités et audités.

`CP-RPT-001` Un tableau de bord ne devient pas une seconde source transactionnelle.  
`CP-RPT-002` Les totaux consolidés se rapprochent des sous-ledgers et signalent les données tardives.  
`CP-RPT-003` Les indicateurs employés ne sont visibles qu’aux rôles justifiés.  
`CP-RPT-004` Les définitions de KPI sont versionnées et accompagnées d’un propriétaire.

---

# 24. Exceptions, connectivité, mode dégradé et continuité

## 24.1 Principes d’exception

| Exception | Comportement sûr | Reprise |
|---|---|---|
| Donnée invalide | Refus avec message métier, aucun commit partiel | Corriger et resoumettre |
| Conflit réservation | Aucun surbooking silencieux | Alternatives/liste d’attente |
| Paiement échoué | Ne pas marquer payé | Nouveau moyen après statut final |
| Paiement indéterminé | Bloquer répétition risquée | Interroger/réconcilier |
| Réseau interrompu | Consultation cache et brouillons non sensibles | Synchronisation idempotente |
| Stock indisponible | Bloquer/substituer avec accord | Mise à jour KDS/catalogue |
| Permission insuffisante | Refus et audit si sensible | Demande d’accès/approbation |
| Approbation refusée | État conservé, aucun effet financier | Corriger ou abandonner |
| Équipement/chambre/véhicule en panne | Bloquer ressource | Maintenance et réaffectation |
| Système indisponible | Procédure papier numérotée limitée | Rattrapage à quatre yeux |

## 24.2 Mode dégradé

Peuvent fonctionner temporairement hors ligne : catalogue déjà synchronisé, consultation limitée, brouillon de commande, file locale d’impression et relevé d’incident. Restent obligatoirement en ligne : paiement électronique, remboursement, approbation, changement de prix/droits, clôture de caisse, fusion client et confirmation finale d’une réservation rare.

### Diagramme D42 — Continuité et reprise

```mermaid
flowchart TD
    A["Incident réseau ou plateforme détecté"] --> B["Qualifier service, site, intégrité et durée"]
    B --> C{"Données ou sécurité compromises ?"}
    C -- Oui --> D["Isoler, préserver preuves et activer incident majeur"]
    C -- Non --> E{"Mode dégradé autorisé pour l'opération ?"}
    E -- Non --> F["Suspendre et informer les utilisateurs"]
    E -- Oui --> G["Utiliser formulaires numérotés/files locales"]
    D --> H["Restaurer depuis environnement sain"]
    F --> H
    G --> I["Retour de connectivité"]
    H --> I
    I --> J["Réconcilier doublons, paiements, caisse et stock"]
    J --> K{"Écarts résolus et contrôlés ?"}
    K -- Non --> L["Escalader et maintenir restrictions"]
    K -- Oui --> M["Reprendre service et réaliser retour d'expérience"]
```

**Ce que ce workflow signifie pour Le CoinParadis.** Le mode dégradé maintient l’activité essentielle sans inventer de paiement réussi ni contourner les contrôles.

## 24.3 Continuité proposée

- Analyse d’impact et objectifs RTO/RPO à valider par activité.
- Sauvegardes automatiques chiffrées, copie isolée/immuable et tests de restauration documentés.
- Procédures papier numérotées et stockées de manière contrôlée pour commandes/inspections essentielles.
- Inventaire des dépendances électricité, Internet, routeur, terminaux, KDS, imprimantes et fournisseurs.
- Exercices périodiques de panne, restauration, compromission et indisponibilité fournisseur.

`CP-BCP-001` Aucun objectif RTO/RPO chiffré n’est déclaré confirmé avant atelier d’impact.  
`CP-BCP-002` La reprise vérifie intégrité et rapprochements avant réouverture complète.  
`CP-BCP-003` Le retour au service normal inclut le rattrapage audité des documents papier.  
`CP-BCP-004` Une sauvegarde n’est considérée valide qu’après restauration testée.

---

# 25. Exigences non fonctionnelles

Les valeurs numériques ci-dessous sont des **cibles proposées**, à mesurer et valider lors du dimensionnement.

| Domaine | Cible proposée | Critère de vérification |
|---|---|---|
| Sécurité | OWASP ASVS niveau adapté au risque ; MFA privilégié | Tests sécurité et matrice de contrôles |
| Disponibilité | 99,9 % mensuel hors maintenance annoncée pour le cœur | Mesure synthétique et incidents |
| Performance | p95 < 2 s pour écrans usuels ; envoi KDS < 3 s en nominal | Tests de charge représentatifs |
| Capacité | Dimensionnement par pics, sites, commandes et fichiers audio | Test x2 pic prévu sans erreur métier |
| Fiabilité | Aucune double facturation sur retry | Tests idempotence/concurrence |
| Accessibilité | WCAG 2.2 AA proposée pour interfaces web | Audit clavier, contraste, lecteur d’écran |
| Utilisabilité | Actions fréquentes réalisables sans jargon technique | Tests utilisateurs par rôle |
| Maintenabilité | Modules, ADR, API documentées, migrations réversibles | Revue architecture et pipeline |
| Observabilité | Logs, métriques, traces, alertes avec corrélation | Exercice incident |
| Interopérabilité | API HTTPS/JSON, OpenAPI, exports standards | Tests de contrat |
| Auditabilité | Preuve complète des opérations critiques | Reconstruction d’échantillons UAT |
| Confidentialité | Minimisation, cloisonnement, chiffrement, cycle de vie | Revue données et droits |
| Sauvegarde | Restauration testée selon objectifs approuvés | Procès-verbal de restauration |
| Compatibilité | Navigateurs maintenus et terminaux ciblés validés | Matrice appareils/navigateurs |

---

# 26. Matrice de traçabilité

Cette matrice couvre les exigences structurantes ; les exigences détaillées restent identifiées dans leurs sections. « Fiche p. » renvoie à la pagination visible de la source primaire.

| ID | Source/statut | Service | Exigence | Workflow | Acteur/contrôle | Entité | Validation |
|---|---|---|---|---|---|---|---|
| `CP-GEN-001` | Mission, dérivé | Transverse | Approbation traçable | Tous sensibles | Gérant/finance | Approval | Atelier |
| `CP-GEN-002` | Mission, recommandé | Transverse | Pas d’auto-approbation | Tous sensibles | `CTRL-FRD-004` | Approval | UAT |
| `CP-ARC-001` | Recommandé | Plateforme | Écritures idempotentes | Paiements/réservations | API | Command | Test technique |
| `CP-CRM-001` | Fiche p.7, dérivé | CRM | Client de passage possible | Vente | Caissier | Customer | Atelier |
| `CP-CRM-002` | Fiche p.7, dérivé | CRM | Déduplication contrôlée | Fusion client | CRM manager | Customer | UAT |
| `CP-CRM-004` | Mission, recommandé | CRM | Consentements séparés | Notification | CRM | ConsentRecord | Juridique |
| `CP-BOOK-001` | Mission, dérivé | Réservation | Prévenir les doubles réservations | `WF-RES-01` et autres | Moteur | Reservation | Concurrence |
| `CP-BOOK-002` | Mission, dérivé | Réservation | Buffers/délais configurables | Réserver | Manager métier | Resource | Atelier |
| `CP-RES-001` | Fiche p.3-4, dérivé | Restaurant | Session QR de table sûre | `WF-RES-02` | Client/serveur | Order | UAT |
| `CP-RES-002` | Mission, dérivé | Restaurant | Signaler allergie/instruction | `WF-RES-02` | Client/cuisine | OrderItem | UAT |
| `CP-RES-003` | Fiche p.4, dérivé | Restaurant | Recette vers consommation théorique | `WF-RES-05` | Cuisine/stock | Recipe | UAT |
| `CP-RES-004` | Fiche p.3-4, dérivé | Restaurant | Réimpression tracée | `WF-RES-05` | Cuisine | PrintJob | Sécurité |
| `CP-RES-005` | Fiche p.4, dérivé | Restaurant | Pourboires/gratuités distincts | `WF-RES-04` | Manager | Adjustment | Finance |
| `CP-BEA-001` | Mission, recommandé | Beauté | Catalogue/durée/compétence configurable | `WF-BEA-01` | Manager beauté | Service | Atelier |
| `CP-BEA-003` | Mission, recommandé | Beauté | Commission en ledger | `WF-BEA-04` | Finance | CommissionEntry | UAT |
| `CP-STU-001` | Fiche p.6, confirmé | Studio | 30 %, 4 h, 15 min, 24 h, 2 reports versionnés | `WF-STU-01/03` | Studio | Policy | Client |
| `CP-STU-002` | Mission, dérivé | Studio | Contrôler dépassement | `WF-STU-02` | Ingénieur | Booking | UAT |
| `CP-STU-003` | Fiche p.6, dérivé | Studio | Versions audio protégées | `WF-STU-04` | Ingénieur | RecordingAsset | Sécurité |
| `CP-STU-004` | Fiche p.6, à valider | Studio | PI, crédits, conservation | `WF-STU-04` | Direction/juridique | Contract | Juridique |
| `CP-VEH-001` | Mission, recommandé | Véhicule | Inspection photo avant/après | `WF-VEH-02/05` | Agent/flotte | Inspection | Atelier |
| `CP-VEH-002` | Mission, recommandé | Véhicule | Caution séparée du revenu | `WF-VEH-02/05` | Finance | DepositLedger | Finance |
| `CP-VEH-003` | Mission, recommandé | Véhicule | Échéances documents | `WF-VEH-01` | Flotte | VehicleDocument | Juridique |
| `CP-VEH-005` | Mission, dérivé | Véhicule | Bloquer actif indisponible | Tous location | Flotte | Vehicle | UAT |
| `CP-HOT-001` | Mission, recommandé | Hôtel | Types/tarifs versionnés | `WF-HOT-01` | Hôtel | RoomTypeRate | Atelier |
| `CP-HOT-002` | Mission, dérivé | Hôtel | Pas de check-in chambre sale | `WF-HOT-02` | Réception | Room | UAT |
| `CP-HOT-003` | Mission, dérivé | Hôtel | Charge interservice traçable | `WF-HOT-04` | Réception/finance | FolioLine | UAT |
| `CP-XSV-001` | Mission, dérivé | Interservice | Corrélation source/destination | `WF-XSV-01/03` | Modules | CrossServiceLink | UAT |
| `CP-FIN-001` | Fiche p.7, dérivé | Finance | Documents uniques | `WF-FIN-01` | Finance | Invoice | Comptable |
| `CP-FIN-002` | PCI, recommandé | Paiement | Ne pas stocker secrets carte | `WF-FIN-01` | PSP | Payment | Sécurité |
| `CP-FIN-003` | Mission, dérivé | Paiement | Référence/statut de chaque tentative | `WF-FIN-01/02` | Caisse | PaymentAttempt | UAT |
| `CP-FIN-004` | Mission, dérivé | Finance | Remboursement borné à la source | `WF-FIN-03` | Manager/finance | Refund | UAT fraude |
| `CP-FIN-005` | Mission, recommandé | Caisse | Comptage aveugle | `WF-FIN-04` | Caissier | CashCount | UAT |
| `CP-INV-001` | Mission, dérivé | Stock | Mouvement immuable | `WF-INV-03/05` | Stock | StockMovement | UAT |
| `CP-INV-003` | Fiche p.4-5, dérivé | Achats | Rapprochement à trois voies | `WF-INV-02/03` | Achats/finance | PO/Receipt | UAT |
| `CP-INV-005` | Fiche p.4, confirmé | Restaurant | Inventaire hebdomadaire | `WF-INV-05` | Stock | StockCount | Client |
| `CP-AST-001` | Mission, dérivé | Actifs | Panne bloque réservation | `WF-AST-02/03` | Maintenance | Asset | UAT |
| `CP-SEC-001` | Mission, recommandé | Sécurité | Appareil conforme pour privilèges | Accès | Admin/sécurité | Device | Sécurité |
| `CP-SEC-004` | Mission, dérivé | Continuité | Plan d’incident | Incident | Direction/sécurité | Incident | Exercice |
| `CP-DATA-001` | Mission, recommandé | Données | Minimisation | Tous | Data owner | DataCategory | Revue privacy |
| `CP-DATA-002` | Mission, recommandé | Données | Masquage des identités | Véhicule/hôtel | Agents autorisés | IdentityDocument | Sécurité |
| `CP-INT-002` | Mission, dérivé | Intégration | Callback financier authentifié | Paiement | PSP/API | Webhook | Test contrat |
| `CP-RPT-002` | Fiche p.9, dérivé | Reporting | Totaux rapprochés | Rapports | Finance | Metric | UAT |
| `CP-BCP-001` | Fiche p.8 vide | Continuité | RTO/RPO à valider | Incident | Direction | BIA | Atelier |
| `CP-BCP-004` | Mission, recommandé | Continuité | Sauvegarde restaurée | Reprise | IT | Backup | Exercice |

---

# 27. Registre des décisions, hypothèses et validations

| ID | Sujet | Interprétation actuelle | Type | Impact | Décision recommandée | À valider |
|---|---|---|---|---|---|---:|
| `DAV-001` | Nom légal | « Le CoinParadis » est le nom cible | Hypothèse | Documents | Confirmer graphie/entité juridique | Oui |
| `DAV-002` | Sites/entités | Plateforme multi-site | Recommandé | Modèle et droits | Conserver dimension site dès v1 | Oui |
| `DAV-003` | Priorité métier | Restaurant pilote | Hypothèse | Roadmap | Piloter le flux le mieux documenté | Oui |
| `DAV-004` | Beauté | Coiffure homme/femme et services configurables | Hypothèse | Catalogue/planning | Atelier métier dédié | Oui |
| `DAV-005` | Hôtel | PMS complet requis | Mission/à valider | Domaine majeur | Atelier avant développement | Oui |
| `DAV-006` | Suites junior | Possiblement hébergement lié au studio | Ambiguïté | Hôtel/studio | Ne pas les modéliser comme confirmées | Oui |
| `DAV-007` | Véhicules | Aucun processus confirmé | Lacune | Risque/contrat | Atelier flotte et juridique | Oui |
| `DAV-008` | Délai restaurant | Une heure est un exemple | Hypothèse | Capacité | Paramètre par créneau/service | Oui |
| `DAV-009` | Priorité cuisine | FIFO ajustable par complexité | Hypothèse | Délais/équité | Définir règles et droit d’arbitrage | Oui |
| `DAV-010` | Gratuités | Cocktail/dessert possibles | Confirmé incomplet | Fraude/marge | Catalogue de motifs et plafonds | Oui |
| `DAV-011` | Pourboires | Gérés avec le serveur | Confirmé incomplet | Paie/caisse | Politique de collecte et distribution | Oui |
| `DAV-012` | Caisse par activité | Confirmée pour trois activités | Confirmé partiel | Finance | Étendre aux cinq selon besoin | Oui |
| `DAV-013` | Monnaie fonctionnelle | Non connue | Lacune | Tous montants | Une monnaie de base, multi-devise contrôlée | Oui |
| `DAV-014` | TVA 18 % | Exemple non juridiquement confirmé | À valider | Facturation | Moteur de taxe configurable | Oui |
| `DAV-015` | Comptabilité | Aucun logiciel retenu | Confirmé | Intégration | Export CSV/API adaptable | Oui |
| `DAV-016` | Paiement carte | PSP externe | Recommandé | PCI/risque | Page hébergée/tokenisation | Oui |
| `DAV-017` | Mobile Money | Wave et Orange | Confirmé | Paiement | Confirmer pays, API et contrats | Oui |
| `DAV-018` | Studio 24/7 | Ouvert en continu | Confirmé | Planning/sécurité | Valider staffing et règles d’accès | Oui |
| `DAV-019` | PI studio | Non répondue | Lacune critique | Contrat/fichiers | Clauses avant ouverture numérique | Oui |
| `DAV-020` | Conservation audio | Non répondue | Lacune critique | Stockage/coût | Politique par offre et contrat | Oui |
| `DAV-021` | Commissions beauté | Applicables « le cas échéant » | Hypothèse | Paie | Activer seulement après règles validées | Oui |
| `DAV-022` | Fidélité | Souhaitée | Confirmé incomplet | Passif/promotions | Ledger de points et règles versionnées | Oui |
| `DAV-023` | WhatsApp | Canal potentiel | Hypothèse | Privacy/coût | Ne pas activer avant validation | Oui |
| `DAV-024` | Offline | Connectivité inconnue | Lacune | Architecture | Mode dégradé limité | Oui |
| `DAV-025` | Cloud | Cloud-first | Recommandé | Exploitation | Valider hébergement, coût, résidence | Oui |
| `DAV-026` | RTO/RPO | Non renseignés | Lacune critique | Continuité | BIA par service | Oui |
| `DAV-027` | Juridiction | Pays/lois non confirmés | Lacune critique | Privacy/fiscalité | Revue locale juridique/comptable | Oui |
| `DAV-028` | Seuils d’approbation | Configurables, aucune valeur inventée | Recommandé | Fraude/UX | Atelier direction/finance | Oui |
| `DAV-029` | Télématique | Non confirmée | Hypothèse | Privacy/flotte | Désactivée par défaut | Oui |
| `DAV-030` | Budget/date | Non renseignés | Lacune | Roadmap | Chiffrage après ateliers et volumes | Oui |

---

# 28. Feuille de route

Les durées sont des estimations relatives, sans engagement calendaire ni budget. Les phases 4 et 5 peuvent se chevaucher uniquement si les équipes et décisions sont disponibles.

### Diagramme D43 — Roadmap proposée

```mermaid
gantt
    title Feuille de route relative Le CoinParadis
    dateFormat  YYYY-MM-DD
    axisFormat  S%W
    section Cadrage
    Phase 0 Validation et normalisation      :p0, 2027-01-04, 4w
    section Fondation
    Phase 1 IAM audit configuration          :p1, after p0, 8w
    Phase 2 CRM réservation finance stock    :p2, after p1, 12w
    section Métiers
    Phase 3 Restaurant pilote beauté studio  :p3, after p2, 14w
    Phase 4 Véhicules et hôtellerie           :p4, after p3, 16w
    section Intégration
    Phase 5 Interservices et analytique       :p5, after p4, 10w
    Phase 6 Durcissement et amélioration      :p6, after p5, 8w
```

Les dates Mermaid sont purement techniques afin de représenter des dépendances ; elles ne constituent pas des dates projet. Les libellés de phase priment.

| Phase | Livrables et porte de sortie |
|---|---|
| 0 — 3 à 4 semaines | Ateliers, processus validés, décisions critiques, volumes, juridiction, MVP et critères de succès |
| 1 — 6 à 8 semaines | IAM, rôles, audit, configuration, CI/CD, observabilité, sauvegarde testée |
| 2 — 8 à 12 semaines | CRM, réservation, catalogue, facture/paiement/caisse, stock/achat, intégrations simulées |
| 3 — 10 à 14 semaines | Restaurant pilote puis beauté/studio, migration minimale, formation et hypercare |
| 4 — 10 à 16 semaines | Véhicules/hôtel après validation contractuelle et opérationnelle |
| 5 — 6 à 10 semaines | Charges interservices, exports réels, tableaux de bord, qualité des données |
| 6 — continu | Tests sécurité, reprise, fraude, optimisation, mises à jour et revue des accès |

Déploiement recommandé : environnement de test, pilote sur un site/service, fonctionnement parallèle limité et explicitement rapproché, décision go/no-go, extension progressive. Aucun import historique n’est effectué sans profilage, déduplication, propriétaire et rapport d’erreurs.

---

# 29. Scénarios UAT et critères d’acceptation

| ID | Scénario | Résultat attendu et preuve |
|---|---|---|
| `UAT-001` | Deux utilisateurs réservent la même ressource | Une seule confirmation ; l’autre reçoit une alternative ; audit corrélé |
| `UAT-002` | Option expirée sans acompte | Ressource libérée, statut expiré, notification unique |
| `UAT-003` | Commande restaurant QR valide | Prix/stock validés, ticket KDS, acteur/canal tracés |
| `UAT-004` | Article en rupture après panier | Production bloquée, substitution/refus explicite, aucun débit indu |
| `UAT-005` | Modification après début cuisine | Autorisation selon règle, delta de stock/facture, ancienne valeur conservée |
| `UAT-006` | Réimpression ticket | Mention copie, raison et acteur audités |
| `UAT-007` | Commande livrée | Affectation, statuts, preuve, facture et notification corrélés |
| `UAT-008` | Rendez-vous beauté avec conflit employé/poste | Refus atomique et alternatives |
| `UAT-009` | Produits ajoutés pendant service beauté | Accord, stock, facture et commission recalculés |
| `UAT-010` | Correction manuelle de commission | Approbation finance et contre-écriture |
| `UAT-011` | Studio réservé avec acompte 30 % | Contrat/règle versionnés, reçu, créneau confirmé |
| `UAT-012` | Troisième demande de report studio | Refus ou dérogation approuvée et auditée |
| `UAT-013` | Dépassement studio créant un conflit | Prolongation refusée/proposée, aucune double réservation |
| `UAT-014` | Fichier audio malveillant ou non autorisé | Quarantaine, alerte, aucun accès public |
| `UAT-015` | Deux versions audio et validation finale | Historique complet, master gelé, lien expirant |
| `UAT-016` | Location sans permis valide | Remise impossible et motif tracé |
| `UAT-017` | Inspection véhicule avant/après avec dommage | Comparatif, preuve, devis/approbation, caution non libérée prématurément |
| `UAT-018` | Extension véhicule en conflit | Refus et instruction de retour |
| `UAT-019` | Panne véhicule | Immobilisation, assistance, maintenance et notifications |
| `UAT-020` | Check-in dans chambre sale | Opération refusée et alternative proposée |
| `UAT-021` | Charge restaurant sur chambre active | Vérification séjour/plafond, ligne folio et origine conservée |
| `UAT-022` | Charge sur séjour clôturé | Refus, aucun mouvement financier |
| `UAT-023` | Checkout avec charge contestée | Séjour en litige, preuve conservée, chambre suit son cycle physique |
| `UAT-024` | Paiement Mobile Money confirmé deux fois | Une allocation unique grâce à l’idempotence |
| `UAT-025` | Timeout paiement puis confirmation tardive | Statut indéterminé puis confirmé par rapprochement, pas de double débit |
| `UAT-026` | Caissier demande son propre remboursement | Auto-approbation refusée et alerte |
| `UAT-027` | Clôture avec écart espèces | Comptage aveugle, motif, approbation distincte et rapport scellé |
| `UAT-028` | Réception partielle fournisseur | Quantité reçue stockée, reliquat ouvert, rapprochement correct |
| `UAT-029` | Ajustement stock inhabituel | Approbation et alerte fraude |
| `UAT-030` | Employé quitte l’entreprise | Sessions/MFA/délégations révoqués et propriété transférée |
| `UAT-031` | Admin tente d’approuver une remise | Refus car rôle technique sans autorité commerciale |
| `UAT-032` | Export massif hors horaire | Blocage ou step-up, événement et alerte sécurité |
| `UAT-033` | Perte réseau pendant brouillon | Brouillon conservé ; aucun paiement/confirmation inventé |
| `UAT-034` | Restauration de sauvegarde | Données intègres, objectifs mesurés, rapprochements réussis |
| `UAT-035` | Demande d’anonymisation | Identifiants retirés selon politique, preuves financières intactes |

La recette doit aussi inclure tests de concurrence, autorisation horizontale/verticale, falsification d’état, rejeu de callback, upload hostile, injection, limites de volume, accessibilité, charge, restauration et reconstruction d’une transaction à partir des journaux.

---

# 30. Audit de cohérence, glossaire et références

## 30.1 Contrôle interne du blueprint

| Domaine | Résultat de revue |
|---|---|
| Métier | Les cinq services disposent de workflows, états, exceptions et responsabilités |
| Workflow | Les décisions ont des branches de refus/échec et une issue auditable |
| Sécurité | Les actions sensibles ont droits, approbation et preuve |
| Finance | Paiement, facture, caisse, caution, remboursement et rapprochement sont séparés |
| Stock | Tout changement est un mouvement ; achat/réception/paiement sont séparés |
| Données | Le client commun ne supprime pas le cloisonnement des dossiers sensibles |
| États | Véhicule/location et chambre/séjour possèdent des cycles distincts |
| Hypothèses | Beauté, véhicule et hôtel restent explicitement à valider |
| Juridique | Aucun délai légal, taux fiscal ou obligation locale n’est déclaré sans validation |
| Architecture | Le monolithe modulaire et les adaptateurs évitent la complexité prématurée |

## 30.2 Glossaire

| Terme | Définition accessible |
|---|---|
| ABAC | Autorisation fondée sur le contexte, par exemple site, horaire ou sensibilité |
| API | Interface permettant à des composants d’échanger de manière contrôlée |
| Audit append-oriented | Journal auquel on ajoute des événements sans réécrire l’historique ordinaire |
| FEFO | Utiliser d’abord ce qui expire d’abord |
| Folio | Compte détaillé d’un séjour hôtelier |
| IAM | Gestion des identités et des droits d’accès |
| Idempotence | Répéter une demande ne crée pas une seconde opération |
| KDS | Écran de suivi des commandes en cuisine |
| Ledger | Registre de mouvements dont le solde résulte des écritures |
| MFA | Authentification utilisant plusieurs facteurs |
| PMS | Système de gestion hôtelière |
| POS | Point de vente et encaissement |
| PWA | Application web installable avec certaines capacités locales |
| RBAC | Autorisation fondée sur les rôles |
| RPO | Perte maximale de données acceptable après incident |
| RTO | Délai cible de reprise après incident |
| SRS | Spécification détaillée des exigences logicielles |
| UAT | Recette métier par les utilisateurs |

## 30.3 Références de conception

- [OWASP Application Security Verification Standard 5.0](https://owasp.org/projects/asvs?tab=main) — exigences de vérification de sécurité applicative.
- [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) — événements, protection et supervision des journaux.
- [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) — validation, quarantaine et stockage des fichiers.
- [NIST Cybersecurity Framework 2.0](https://www.nist.gov/cyberframework) — gouverner, identifier, protéger, détecter, répondre et reprendre.
- [NIST SP 800-63-4](https://pages.nist.gov/800-63-4/sp800-63.html) — identité et authentification numérique.
- [PCI DSS 4.0.1](https://www.pcisecuritystandards.org/document_library/) — protection des données de paiement selon périmètre applicable.
- [OpenTravel Specifications](https://opentravel.org/Specifications/) — vocabulaire d’interopérabilité voyage/hospitalité, sans reproduction de produit.
- [Documentation Mermaid](https://mermaid.js.org/syntax/flowchart.html) — syntaxe des diagrammes.

## 30.4 Condition de passage à la SRS

La conception détaillée peut commencer lorsque les décisions `DAV-003`, `DAV-004`, `DAV-005`, `DAV-007`, `DAV-013`, `DAV-014`, `DAV-016`, `DAV-019`, `DAV-020`, `DAV-026`, `DAV-027`, `DAV-028` et `DAV-030` possèdent un propriétaire et une décision formelle. Les exigences validées seront alors décomposées en API, écrans, règles, schémas physiques, critères de sécurité et backlog, sans perdre les identifiants de traçabilité de ce blueprint.
