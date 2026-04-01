# MCP Server — Planificateur de Vacances Ferroviaires

Ce serveur MCP (Model Context Protocol) permet aux assistants d'IA (comme Claude Desktop) de planifier des itinéraires de vacances de bout-en-bout en combinant :
- Les trajets gratuits **TGV Max** (SNCF) en France.
- Le pass **Italia in Tour** (Trenitalia) pour explorer l'Italie en trains régionaux.

## Fonctionnalités

### Outils (Tools)
1. **SNCF TGV Max & Tous Trains**
   - `search_tgvmax_trains` : Recherche tous les trains (TGV, Intercités de nuit, TER) et estime le budget si TGV Max n'est pas applicable (0€ si applicable). Retourne un prix de secours si aucun train direct gratuit n'est trouvé.
   - `search_tgvmax_flexible` : Recherche sur une plage de 30 jours pour la flexibilité.
   - `get_sncf_stations` : Liste des gares compatibles.

2. **Trenitalia & Italia in Tour**
   - `search_trenitalia_regional` : Recherche de trains régionaux.
   - `check_italia_in_tour_coverage` : Vérification des exclusions (Cinque Terre, Trenord, etc.).
   - `calculate_italia_in_tour_value` : Comparateur de prix ticket unitaire vs Pass.

3. **Planificateur intelligent**
   - `plan_vacation_itinerary` : Crée un guide de voyage jour par jour transfrontalier.
   - `find_best_departure_date` : Trouve le moment idéal pour partir selon le stock de places gratuites.

### Ressources (Resources)
- `resource://sncf/stations`
- `resource://trenitalia/stations`
- `resource://trenitalia/italia-in-tour/exclusions`
- `resource://planner/popular-itineraries`

## Installation

```bash
cd projet
npm install
npm run build
```

## Configuration Claude Desktop

Ajoutez ce bloc à votre fichier `claude_desktop_config.json` (situé dans `~/.config/Claude/claude_desktop_config.json` ou `%APPDATA%\Claude\claude_desktop_config.json`) :

```json
{
  "mcpServers": {
    "vacationPlanner": {
      "command": "node",
      "args": [
        "/chemin/absolu/vers/max-mcp-planner/projet/dist/index.js"
      ]
    }
  }
}
```

## Exemples d'utilisation par l'IA

* "Je suis abonné MAX Jeune et je vis à Paris. Peux-tu me planifier 7 jours de vacances en Italie la première semaine d'avril ?"
* "Quels sont les jours où il y a le plus de trains gratuits entre Lyon et Nice entre le 10 et le 25 mai ?"
* "Est-ce que le pass Italia in Tour 3 jours à 35€ vaut le coup si je fais Florence -> Pise -> Sienne -> Florence ?"
* "Attention avec les Cinque Terre. Est-ce que mon trajet Levanto - Monterosso est couvert par le pass ?"

## Développement & Tests

```bash
# Lancer les tests unitaires
npm run test

# Lancer le serveur en mode dev (avec tsx)
npm run dev
```

## Limites d'API et Avertissements

- **SNCF** : L'API Open Data (tgvmax) est limitée en interne par le serveur MCP à 10 requêtes par seconde pour éviter les erreurs `429`. Les données sont récupérées en direct, reflétant la disponibilité à J+30.
- **Trenitalia** : Le serveur utilise l'endpoint BFF de Lefrecce. Ce endpoint est reverse-engineeré et fortement rate-limité. Le validateur de pass intègre des prix de secours au cas où la requête bloque en authentification.
