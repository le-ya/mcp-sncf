# Analyse du code source tgvmax-cli

## Architecture

Le projet `tgvmax-cli` est un workspace Rust composé de deux crates :

- **tgvmax-core** — Bibliothèque : client API, modèles de données, types d'erreur. Aucune dépendance CLI.
- **tgvmax-cli** — Binaire : interface CLI (clap), cache local des gares, formatage de sortie (table/JSON).

## Structures de données

### Gares (`Station`)
```rust
pub struct Station {
    pub name: String,  // Nom SNCF en majuscules, ex: "PARIS (intramuros)"
}
```
- Pas de code UIC, pas de coordonnées GPS — uniquement le nom textuel.
- Les gares sont récupérées dynamiquement via l'API et mises en cache 24h.

### Paramètres de recherche (`SearchParams`)
```rust
pub struct SearchParams {
    pub origin: String,       // Nom exact de la gare d'origine
    pub destination: String,  // Nom exact de la gare de destination
    pub date: NaiveDate,      // Date au format chrono
}
```

### Proposition de train (`Proposal`)
```rust
pub struct Proposal {
    pub train_number: String,  // Numéro du train (ex: "6607")
    pub departure: String,     // Heure de départ "HH:MM"
    pub arrival: String,       // Heure d'arrivée "HH:MM"
    pub origin: String,        // Nom de la gare d'origine
    pub destination: String,   // Nom de la gare de destination
}
```

### Enregistrement API brut (`OpenDataRecord`)
```rust
pub struct OpenDataRecord {
    pub date: Option<String>,          // "YYYY-MM-DD"
    pub origine: Option<String>,       // Nom de la gare d'origine
    pub destination: Option<String>,   // Nom de la gare de destination
    pub train_no: Option<String>,      // Numéro du train
    pub heure_depart: Option<String>,  // "HH:MM"
    pub heure_arrivee: Option<String>, // "HH:MM"
    pub od_happy_card: Option<String>, // "OUI" si place dispo TGV Max
}
```

## Appels HTTP

### 1. Recherche de trains (API v1)
- **Endpoint** : `https://data.sncf.com/api/records/1.0/search/`
- **Méthode** : GET
- **Paramètres** :
  | Paramètre | Valeur |
  |-----------|--------|
  | `dataset` | `tgvmax` |
  | `refine.origine` | Nom exact de la gare d'origine |
  | `refine.destination` | Nom exact de la gare de destination |
  | `refine.od_happy_card` | `OUI` |
  | `refine.date` | `YYYY-MM-DD` |
  | `sort` | `heure_depart` |
  | `rows` | `100` |
- **Réponse** : `OpenDataResponse` avec `nhits` (total) et `records[]` contenant les `OpenDataRecord`
- **Pas de clé API requise**

### 2. Liste des gares (API v2 — agrégation group_by)
- **Endpoint** : `https://data.sncf.com/api/explore/v2.1/catalog/datasets/tgvmax/records`
- **Méthode** : GET
- **Paramètres** :
  | Paramètre | Valeur |
  |-----------|--------|
  | `select` | `{field} as name` |
  | `group_by` | `origine` ou `destination` |
  | `limit` | `500` |
- **Logique** : Deux requêtes (une pour `origine`, une pour `destination`), puis fusion/dédoublonnage des noms.
- **Timeout** : 30 secondes

## Logique de filtrage des places à 0€

Le filtrage se fait directement côté API via le paramètre `refine.od_happy_card=OUI`. Seuls les trains avec des places TGV Max disponibles sont retournés.

## Déduplication

Deux niveaux de déduplication :
1. **Intra-réponse** (`dedup_proposals`) : par `(train_no, heure_depart)` — l'API retourne parfois des doublons.
2. **Inter-requêtes** (`dedup_cross_query`) : par `train_number` seul — quand on cherche depuis plusieurs gares (ex: "PARIS (intramuros)" + "PARIS MONTPARNASSE"), le même train physique apparaît avec des heures différentes.

## Gestion des erreurs

- **tgvmax-core** : Enum `TgvmaxError` avec 3 variantes :
  - `Http(reqwest::Error)` — erreur réseau
  - `Parse(String)` — erreur de désérialisation JSON
  - `Api { status: u16, message: String }` — code HTTP non-2xx
- **tgvmax-cli** : `anyhow::Result` pour ergonomie, échecs non-critiques affichés en stderr comme avertissements
- **Pas de retry/backoff** implémenté
- **Pas de rate limiting** implémenté

## Cache

- Fichier : `~/.config/tgvmax/stations_cache.json`
- TTL : 24 heures
- Contenu : liste sérialisée de `Station` avec timestamp
- Rafraîchissement forcé via flag `--refresh`

## Points clés pour l'implémentation MCP

1. L'API v1 (`/api/records/1.0/search/`) utilise des noms de champs français (`origine`, `heure_depart`, `od_happy_card`)
2. L'API ne nécessite pas d'authentification
3. Le filtrage `od_happy_card=OUI` est le mécanisme central pour les places à 0€
4. Les noms de gares sont en MAJUSCULES et peuvent contenir des parenthèses
5. La résolution de gares est un fuzzy match (substring case-insensitive)
6. Le format de date API est `YYYY-MM-DD`
7. Limite de 100 résultats par requête de trains, 500 pour les gares
