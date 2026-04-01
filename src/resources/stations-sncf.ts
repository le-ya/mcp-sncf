import type { SncfStation } from "../utils/types.js";

/**
 * Curated list of major SNCF TGV Max-compatible stations.
 * Grouped by region with UIC codes and approximate GPS coordinates.
 * This list is supplemented at runtime by dynamic data from the SNCF API.
 */
export const SNCF_STATIONS: SncfStation[] = [
    // ─── Île-de-France ──────────────────────────────────────────────────
    { name: "PARIS (intramuros)", uic_code: "8727100", region: "Île-de-France", latitude: 48.8566, longitude: 2.3522 },
    { name: "PARIS MONTPARNASSE", uic_code: "8739100", region: "Île-de-France", latitude: 48.8414, longitude: 2.3209 },
    { name: "MASSY TGV / PARIS (RER)", uic_code: "8739110", region: "Île-de-France", latitude: 48.7254, longitude: 2.2609 },
    { name: "MARNE LA VALLEE", uic_code: "8711184", region: "Île-de-France", latitude: 48.8583, longitude: 2.7769 },
    { name: "AEROPORT CDG 2 TGV", uic_code: "8727141", region: "Île-de-France", latitude: 49.0047, longitude: 2.5724 },

    // ─── Auvergne-Rhône-Alpes ──────────────────────────────────────────
    { name: "LYON (intramuros)", uic_code: "8774100", region: "Auvergne-Rhône-Alpes", latitude: 45.7640, longitude: 4.8357 },
    { name: "LYON PART DIEU", uic_code: "8774107", region: "Auvergne-Rhône-Alpes", latitude: 45.7606, longitude: 4.8600 },
    { name: "LYON PERRACHE", uic_code: "8774109", region: "Auvergne-Rhône-Alpes", latitude: 45.7487, longitude: 4.8266 },
    { name: "GRENOBLE", uic_code: "8774208", region: "Auvergne-Rhône-Alpes", latitude: 45.1885, longitude: 5.7245 },
    { name: "ANNECY", uic_code: "8774401", region: "Auvergne-Rhône-Alpes", latitude: 45.9016, longitude: 6.1210 },
    { name: "CHAMBERY", uic_code: "8774302", region: "Auvergne-Rhône-Alpes", latitude: 45.5715, longitude: 5.9172 },
    { name: "VALENCE TGV", uic_code: "8774130", region: "Auvergne-Rhône-Alpes", latitude: 44.9787, longitude: 4.9695 },
    { name: "CLERMONT FERRAND", uic_code: "8773100", region: "Auvergne-Rhône-Alpes", latitude: 45.7772, longitude: 3.0870 },
    { name: "ST ETIENNE", uic_code: "8774305", region: "Auvergne-Rhône-Alpes", latitude: 45.4397, longitude: 4.3900 },

    // ─── Provence-Alpes-Côte d'Azur ────────────────────────────────────
    { name: "MARSEILLE ST CHARLES", uic_code: "8775100", region: "Provence-Alpes-Côte d'Azur", latitude: 43.3028, longitude: 5.3805 },
    { name: "AIX EN PROVENCE TGV", uic_code: "8775120", region: "Provence-Alpes-Côte d'Azur", latitude: 43.4553, longitude: 5.3173 },
    { name: "NICE VILLE", uic_code: "8775605", region: "Provence-Alpes-Côte d'Azur", latitude: 43.7044, longitude: 7.2620 },
    { name: "CANNES", uic_code: "8775517", region: "Provence-Alpes-Côte d'Azur", latitude: 43.5516, longitude: 7.0145 },
    { name: "TOULON", uic_code: "8775401", region: "Provence-Alpes-Côte d'Azur", latitude: 43.1264, longitude: 5.9310 },
    { name: "AVIGNON TGV", uic_code: "8775126", region: "Provence-Alpes-Côte d'Azur", latitude: 43.9217, longitude: 4.7862 },
    { name: "ANTIBES", uic_code: "8775530", region: "Provence-Alpes-Côte d'Azur", latitude: 43.5872, longitude: 7.1199 },
    { name: "MENTON", uic_code: "8775627", region: "Provence-Alpes-Côte d'Azur", latitude: 43.7754, longitude: 7.4977 },
    { name: "VENTIMIGLIA", uic_code: "8300091", region: "Provence-Alpes-Côte d'Azur", latitude: 43.7910, longitude: 7.6043 },

    // ─── Occitanie ─────────────────────────────────────────────────────
    { name: "TOULOUSE MATABIAU", uic_code: "8778100", region: "Occitanie", latitude: 43.6112, longitude: 1.4540 },
    { name: "MONTPELLIER", uic_code: "8778200", region: "Occitanie", latitude: 43.6047, longitude: 3.8807 },
    { name: "NIMES", uic_code: "8778116", region: "Occitanie", latitude: 43.8322, longitude: 4.3664 },
    { name: "PERPIGNAN", uic_code: "8778403", region: "Occitanie", latitude: 42.6978, longitude: 2.8793 },
    { name: "BEZIERS", uic_code: "8778212", region: "Occitanie", latitude: 43.3461, longitude: 3.2209 },
    { name: "NARBONNE", uic_code: "8778216", region: "Occitanie", latitude: 43.1901, longitude: 2.9995 },
    { name: "CARCASSONNE", uic_code: "8778218", region: "Occitanie", latitude: 43.2163, longitude: 2.3532 },

    // ─── Nouvelle-Aquitaine ────────────────────────────────────────────
    { name: "BORDEAUX ST JEAN", uic_code: "8778100", region: "Nouvelle-Aquitaine", latitude: 44.8254, longitude: -0.5569 },
    { name: "LA ROCHELLE VILLE", uic_code: "8757400", region: "Nouvelle-Aquitaine", latitude: 46.1557, longitude: -1.1419 },
    { name: "POITIERS", uic_code: "8757300", region: "Nouvelle-Aquitaine", latitude: 46.5803, longitude: 0.3331 },
    { name: "ANGOULEME", uic_code: "8757405", region: "Nouvelle-Aquitaine", latitude: 45.6509, longitude: 0.1562 },
    { name: "LIMOGES", uic_code: "8769200", region: "Nouvelle-Aquitaine", latitude: 45.8363, longitude: 1.2611 },
    { name: "PAU", uic_code: "8778708", region: "Nouvelle-Aquitaine", latitude: 43.2951, longitude: -0.3708 },
    { name: "BAYONNE", uic_code: "8778703", region: "Nouvelle-Aquitaine", latitude: 43.4934, longitude: -1.4742 },
    { name: "BIARRITZ", uic_code: "8778704", region: "Nouvelle-Aquitaine", latitude: 43.4715, longitude: -1.5586 },
    { name: "HENDAYE", uic_code: "8778726", region: "Nouvelle-Aquitaine", latitude: 43.3560, longitude: -1.7731 },

    // ─── Bretagne ──────────────────────────────────────────────────────
    { name: "RENNES", uic_code: "8739700", region: "Bretagne", latitude: 48.1036, longitude: -1.6727 },
    { name: "BREST", uic_code: "8739400", region: "Bretagne", latitude: 48.3878, longitude: -4.4862 },
    { name: "QUIMPER", uic_code: "8739500", region: "Bretagne", latitude: 47.9961, longitude: -4.0979 },
    { name: "ST BRIEUC", uic_code: "8739501", region: "Bretagne", latitude: 48.5179, longitude: -2.7615 },
    { name: "LORIENT", uic_code: "8739503", region: "Bretagne", latitude: 47.7469, longitude: -3.3670 },
    { name: "VANNES", uic_code: "8739505", region: "Bretagne", latitude: 47.6563, longitude: -2.7571 },

    // ─── Pays de la Loire ──────────────────────────────────────────────
    { name: "NANTES", uic_code: "8758700", region: "Pays de la Loire", latitude: 47.2172, longitude: -1.5418 },
    { name: "LE MANS", uic_code: "8739600", region: "Pays de la Loire", latitude: 47.9958, longitude: 0.1927 },
    { name: "ANGERS ST LAUD", uic_code: "8758108", region: "Pays de la Loire", latitude: 47.4639, longitude: -0.5568 },
    { name: "ST NAZAIRE", uic_code: "8758710", region: "Pays de la Loire", latitude: 47.2847, longitude: -2.1978 },
    { name: "LA ROCHE SUR YON", uic_code: "8758500", region: "Pays de la Loire", latitude: 46.6720, longitude: -1.4283 },
    { name: "LES SABLES D OLONNE", uic_code: "8758504", region: "Pays de la Loire", latitude: 46.4974, longitude: -1.7859 },

    // ─── Grand Est ─────────────────────────────────────────────────────
    { name: "STRASBOURG", uic_code: "8717100", region: "Grand Est", latitude: 48.5851, longitude: 7.7356 },
    { name: "METZ VILLE", uic_code: "8717200", region: "Grand Est", latitude: 49.1096, longitude: 6.1769 },
    { name: "NANCY VILLE", uic_code: "8717300", region: "Grand Est", latitude: 48.6888, longitude: 6.1764 },
    { name: "REIMS", uic_code: "8717400", region: "Grand Est", latitude: 49.2581, longitude: 4.0240 },
    { name: "MULHOUSE VILLE", uic_code: "8717107", region: "Grand Est", latitude: 47.7412, longitude: 7.3426 },
    { name: "COLMAR", uic_code: "8717109", region: "Grand Est", latitude: 48.0728, longitude: 7.3476 },

    // ─── Hauts-de-France ───────────────────────────────────────────────
    { name: "LILLE EUROPE", uic_code: "8727100", region: "Hauts-de-France", latitude: 50.6389, longitude: 3.0755 },
    { name: "LILLE FLANDRES", uic_code: "8727107", region: "Hauts-de-France", latitude: 50.6367, longitude: 3.0709 },
    { name: "AMIENS", uic_code: "8728700", region: "Hauts-de-France", latitude: 49.8896, longitude: 2.3009 },
    { name: "ARRAS", uic_code: "8728800", region: "Hauts-de-France", latitude: 50.2881, longitude: 2.7759 },

    // ─── Bourgogne-Franche-Comté ───────────────────────────────────────
    { name: "DIJON VILLE", uic_code: "8768100", region: "Bourgogne-Franche-Comté", latitude: 47.3234, longitude: 5.0272 },
    { name: "BESANCON FRANCHE COMTE TGV", uic_code: "8768142", region: "Bourgogne-Franche-Comté", latitude: 47.3133, longitude: 5.9530 },
    { name: "LE CREUSOT TGV", uic_code: "8768105", region: "Bourgogne-Franche-Comté", latitude: 46.7755, longitude: 4.4384 },
    { name: "BELFORT MONTBELIARD TGV", uic_code: "8768145", region: "Bourgogne-Franche-Comté", latitude: 47.5856, longitude: 6.8969 },

    // ─── Normandie ─────────────────────────────────────────────────────
    { name: "ROUEN", uic_code: "8741100", region: "Normandie", latitude: 49.4490, longitude: 1.0873 },
    { name: "LE HAVRE", uic_code: "8741200", region: "Normandie", latitude: 49.4938, longitude: 0.1272 },
    { name: "CAEN", uic_code: "8741500", region: "Normandie", latitude: 49.1784, longitude: -0.3463 },

    // ─── Centre-Val de Loire ───────────────────────────────────────────
    { name: "TOURS", uic_code: "8753100", region: "Centre-Val de Loire", latitude: 47.3888, longitude: 0.6948 },
    { name: "ORLEANS", uic_code: "8751100", region: "Centre-Val de Loire", latitude: 47.9082, longitude: 1.9053 },
    { name: "ST PIERRE DES CORPS", uic_code: "8753106", region: "Centre-Val de Loire", latitude: 47.3878, longitude: 0.7280 },
];

/**
 * Get SNCF stations grouped by region.
 */
export function getStationsByRegion(): Record<string, SncfStation[]> {
    const grouped: Record<string, SncfStation[]> = {};
    for (const station of SNCF_STATIONS) {
        const region = station.region ?? "Autre";
        if (!grouped[region]) grouped[region] = [];
        grouped[region].push(station);
    }
    return grouped;
}

/**
 * Find a station by name (case-insensitive substring match, like the Rust CLI).
 */
export function findSncfStation(query: string): SncfStation[] {
    const lowerQuery = query.toLowerCase();
    return SNCF_STATIONS.filter((s) => s.name.toLowerCase().includes(lowerQuery));
}

/**
 * Resolve a station query to the SNCF API-compatible name.
 * If the query matches a known station, use its exact name.
 * Otherwise return the query as-is (the SNCF API will handle it).
 */
export function resolveStationName(query: string): string {
    const matches = findSncfStation(query);
    if (matches.length === 1) return matches[0].name;
    // Exact match (case-insensitive)
    const exact = SNCF_STATIONS.find(
        (s) => s.name.toLowerCase() === query.toLowerCase()
    );
    if (exact) return exact.name;
    return query.toUpperCase();
}
