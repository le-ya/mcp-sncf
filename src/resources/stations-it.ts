import type { ItalianStation } from "../utils/types.js";

// ─── Cinque Terre Exclusion Zone ─────────────────────────────────────────────

const CINQUE_TERRE_STATIONS = [
    "Levanto",
    "Monterosso",
    "Vernazza",
    "Corniglia",
    "Manarola",
    "Riomaggiore",
    "La Spezia Centrale",
];

// ─── Trenord (Lombardy) Stations ─────────────────────────────────────────────
// These are operated by Trenord, not Trenitalia, and excluded from Italia in Tour

const TRENORD_REGIONS = ["Lombardia"];

// ─── Bolzano Province ────────────────────────────────────────────────────────

const BOLZANO_STATIONS = [
    "Bolzano",
    "Merano",
    "Bressanone",
    "Vipiteno",
    "Fortezza",
    "Brennero",
    "Brunico",
    "San Candido",
];

// ─── Trento–Bassano del Grappa line ──────────────────────────────────────────

const TRENTO_BASSANO_STATIONS = [
    "Trento",
    "Borgo Valsugana",
    "Bassano del Grappa",
    "Pergine Valsugana",
    "Caldonazzo",
    "Levico Terme",
    "Grigno",
    "Primolano",
    "Cismon del Grappa",
    "Carpanè-Valstagna",
];

// ─── Micotra line (Trieste–Tarvisio) ────────────────────────────────────────

const MICOTRA_STATIONS = [
    "Trieste Centrale",
    "Monfalcone",
    "Gorizia Centrale",
    "Udine",
    "Gemona del Friuli",
    "Tarvisio Boscoverde",
];

// ─── Exclusion rule checker ──────────────────────────────────────────────────

export interface ExclusionCheckResult {
    excluded: boolean;
    reason?: string;
}

/**
 * Check if a station or route is excluded from Italia in Tour coverage.
 */
export function checkExclusion(
    origin: string,
    destination: string
): ExclusionCheckResult {
    const originLower = origin.toLowerCase();
    const destLower = destination.toLowerCase();

    // Cinque Terre
    for (const station of CINQUE_TERRE_STATIONS) {
        const stationLower = station.toLowerCase();
        if (originLower.includes(stationLower) || destLower.includes(stationLower)) {
            // Only between Levanto and La Spezia
            const originCT = CINQUE_TERRE_STATIONS.some((s) =>
                originLower.includes(s.toLowerCase())
            );
            const destCT = CINQUE_TERRE_STATIONS.some((s) =>
                destLower.includes(s.toLowerCase())
            );
            if (originCT && destCT) {
                return {
                    excluded: true,
                    reason:
                        "Zone Cinque Terre exclue — les gares entre Levanto et La Spezia Centrale ne sont pas couvertes par Italia in Tour",
                };
            }
        }
    }

    // Bolzano Province
    for (const station of BOLZANO_STATIONS) {
        const stationLower = station.toLowerCase();
        if (originLower.includes(stationLower) || destLower.includes(stationLower)) {
            return {
                excluded: true,
                reason:
                    "Province autonome de Bolzano exclue — les lignes vers/depuis Bolzano ne sont pas couvertes par Italia in Tour",
            };
        }
    }

    // Trento–Bassano del Grappa
    const originTrentoBassano = TRENTO_BASSANO_STATIONS.some((s) =>
        originLower.includes(s.toLowerCase())
    );
    const destTrentoBassano = TRENTO_BASSANO_STATIONS.some((s) =>
        destLower.includes(s.toLowerCase())
    );
    if (originTrentoBassano && destTrentoBassano) {
        return {
            excluded: true,
            reason:
                "Ligne Trento–Bassano del Grappa exclue — cette ligne n'est pas couverte par Italia in Tour",
        };
    }

    // Micotra (Trieste–Tarvisio)
    const originMicotra = MICOTRA_STATIONS.some((s) =>
        originLower.includes(s.toLowerCase())
    );
    const destMicotra = MICOTRA_STATIONS.some((s) =>
        destLower.includes(s.toLowerCase())
    );
    if (originMicotra && destMicotra) {
        // Only flag if it's genuinely the Micotra route (both on Trieste-Tarvisio line)
        const originIdx = MICOTRA_STATIONS.findIndex((s) =>
            originLower.includes(s.toLowerCase())
        );
        const destIdx = MICOTRA_STATIONS.findIndex((s) =>
            destLower.includes(s.toLowerCase())
        );
        if (originIdx >= 0 && destIdx >= 0 && originIdx !== destIdx) {
            return {
                excluded: true,
                reason:
                    'Trains "Micotra" (ligne Trieste Centrale–Tarvisio Boscoverde) exclus — non couverts par Italia in Tour',
            };
        }
    }

    return { excluded: false };
}

/**
 * Check if a station is in a Trenord (Lombardy) region.
 */
export function isTrenordStation(station: ItalianStation): boolean {
    return TRENORD_REGIONS.includes(station.region);
}

/**
 * Check if a station name looks like it's in Lombardy (heuristic).
 */
export function isLombardyStation(stationName: string): boolean {
    const lombardyKeyStations = [
        "milano", "bergamo", "brescia", "como", "cremona", "lecco",
        "lodi", "mantova", "monza", "pavia", "sondrio", "varese",
        "gallarate", "busto arsizio", "saronno", "treviglio",
    ];
    const lower = stationName.toLowerCase();
    return lombardyKeyStations.some((s) => lower.includes(s));
}

// ─── Italian Station Database ────────────────────────────────────────────────

export const ITALIAN_STATIONS: ItalianStation[] = [
    // ─── Liguria (gateway from France) ────────────────────────────────
    { name: "Ventimiglia", code: "830008300", region: "Liguria" },
    { name: "Bordighera", code: "830008318", region: "Liguria" },
    { name: "Sanremo", code: "830008326", region: "Liguria" },
    { name: "Imperia", code: "830008334", region: "Liguria" },
    { name: "Savona", code: "830008367", region: "Liguria" },
    { name: "Genova Piazza Principe", code: "830008407", region: "Liguria" },
    { name: "Genova Brignole", code: "830008409", region: "Liguria" },
    { name: "La Spezia Centrale", code: "830008463", region: "Liguria" },

    // ─── Cinque Terre (excluded from Italia in Tour) ──────────────────
    { name: "Levanto", code: "830008458", region: "Liguria", is_excluded_italia_in_tour: true, exclusion_reason: "Zone Cinque Terre" },
    { name: "Monterosso", code: "830008459", region: "Liguria", is_excluded_italia_in_tour: true, exclusion_reason: "Zone Cinque Terre" },
    { name: "Vernazza", code: "830008460", region: "Liguria", is_excluded_italia_in_tour: true, exclusion_reason: "Zone Cinque Terre" },
    { name: "Corniglia", code: "830008461", region: "Liguria", is_excluded_italia_in_tour: true, exclusion_reason: "Zone Cinque Terre" },
    { name: "Manarola", code: "830008462", region: "Liguria", is_excluded_italia_in_tour: true, exclusion_reason: "Zone Cinque Terre" },
    { name: "Riomaggiore", code: "830008464", region: "Liguria", is_excluded_italia_in_tour: true, exclusion_reason: "Zone Cinque Terre" },

    // ─── Piemonte ─────────────────────────────────────────────────────
    { name: "Torino Porta Nuova", code: "830000219", region: "Piemonte" },
    { name: "Torino Porta Susa", code: "830000222", region: "Piemonte" },
    { name: "Alessandria", code: "830000248", region: "Piemonte" },
    { name: "Novara", code: "830000235", region: "Piemonte" },
    { name: "Asti", code: "830000206", region: "Piemonte" },
    { name: "Cuneo", code: "830000313", region: "Piemonte" },

    // ─── Lombardia (Trenord — excluded) ───────────────────────────────
    { name: "Milano Centrale", code: "830000100", region: "Lombardia", is_excluded_italia_in_tour: true, exclusion_reason: "Territoire Trenord (Lombardie)" },
    { name: "Milano Porta Garibaldi", code: "830000101", region: "Lombardia", is_excluded_italia_in_tour: true, exclusion_reason: "Territoire Trenord (Lombardie)" },
    { name: "Bergamo", code: "830000130", region: "Lombardia", is_excluded_italia_in_tour: true, exclusion_reason: "Territoire Trenord (Lombardie)" },
    { name: "Brescia", code: "830000141", region: "Lombardia", is_excluded_italia_in_tour: true, exclusion_reason: "Territoire Trenord (Lombardie)" },
    { name: "Como", code: "830000108", region: "Lombardia", is_excluded_italia_in_tour: true, exclusion_reason: "Territoire Trenord (Lombardie)" },

    // ─── Veneto ───────────────────────────────────────────────────────
    { name: "Venezia Santa Lucia", code: "830005824", region: "Veneto" },
    { name: "Venezia Mestre", code: "830005813", region: "Veneto" },
    { name: "Verona Porta Nuova", code: "830005706", region: "Veneto" },
    { name: "Padova", code: "830005800", region: "Veneto" },
    { name: "Vicenza", code: "830005771", region: "Veneto" },
    { name: "Treviso Centrale", code: "830005863", region: "Veneto" },

    // ─── Emilia-Romagna ───────────────────────────────────────────────
    { name: "Bologna Centrale", code: "830005900", region: "Emilia-Romagna" },
    { name: "Rimini", code: "830006100", region: "Emilia-Romagna" },
    { name: "Parma", code: "830005404", region: "Emilia-Romagna" },
    { name: "Modena", code: "830005500", region: "Emilia-Romagna" },
    { name: "Ravenna", code: "830006089", region: "Emilia-Romagna" },
    { name: "Ferrara", code: "830005586", region: "Emilia-Romagna" },
    { name: "Piacenza", code: "830005300", region: "Emilia-Romagna" },

    // ─── Toscana ──────────────────────────────────────────────────────
    { name: "Firenze Santa Maria Novella", code: "830006300", region: "Toscana" },
    { name: "Pisa Centrale", code: "830006500", region: "Toscana" },
    { name: "Siena", code: "830006359", region: "Toscana" },
    { name: "Lucca", code: "830006448", region: "Toscana" },
    { name: "Livorno Centrale", code: "830006532", region: "Toscana" },
    { name: "Arezzo", code: "830006236", region: "Toscana" },
    { name: "Grosseto", code: "830006600", region: "Toscana" },

    // ─── Lazio ────────────────────────────────────────────────────────
    { name: "Roma Termini", code: "830007100", region: "Lazio" },
    { name: "Roma Tiburtina", code: "830007104", region: "Lazio" },
    { name: "Roma Fiumicino Aeroporto", code: "830007171", region: "Lazio" },

    // ─── Campania ─────────────────────────────────────────────────────
    { name: "Napoli Centrale", code: "830007500", region: "Campania" },
    { name: "Salerno", code: "830007600", region: "Campania" },
    { name: "Caserta", code: "830007432", region: "Campania" },
    { name: "Pompei", code: "830007548", region: "Campania" },
    { name: "Sorrento", code: "830007559", region: "Campania" },

    // ─── Puglia ───────────────────────────────────────────────────────
    { name: "Bari Centrale", code: "830008200", region: "Puglia" },
    { name: "Lecce", code: "830008270", region: "Puglia" },
    { name: "Brindisi", code: "830008262", region: "Puglia" },
    { name: "Taranto", code: "830008246", region: "Puglia" },
    { name: "Foggia", code: "830008100", region: "Puglia" },

    // ─── Calabria ─────────────────────────────────────────────────────
    { name: "Reggio Calabria Centrale", code: "830008700", region: "Calabria" },
    { name: "Cosenza", code: "830008604", region: "Calabria" },
    { name: "Catanzaro Lido", code: "830008653", region: "Calabria" },
    { name: "Lamezia Terme Centrale", code: "830008632", region: "Calabria" },

    // ─── Sicilia ──────────────────────────────────────────────────────
    { name: "Palermo Centrale", code: "830008900", region: "Sicilia" },
    { name: "Catania Centrale", code: "830008977", region: "Sicilia" },
    { name: "Messina Centrale", code: "830008800", region: "Sicilia" },
    { name: "Siracusa", code: "830008984", region: "Sicilia" },
    { name: "Agrigento Centrale", code: "830008949", region: "Sicilia" },
    { name: "Taormina-Giardini", code: "830008964", region: "Sicilia" },
    { name: "Trapani", code: "830008935", region: "Sicilia" },
    { name: "Cefalù", code: "830008901", region: "Sicilia" },

    // ─── Sardegna ─────────────────────────────────────────────────────
    { name: "Cagliari", code: "830009100", region: "Sardegna" },
    { name: "Sassari", code: "830009200", region: "Sardegna" },
    { name: "Olbia", code: "830009209", region: "Sardegna" },

    // ─── Trentino-Alto Adige (partially excluded) ─────────────────────
    { name: "Trento", code: "830005544", region: "Trentino-Alto Adige" },
    { name: "Bolzano", code: "830005535", region: "Trentino-Alto Adige", is_excluded_italia_in_tour: true, exclusion_reason: "Province autonome de Bolzano" },
    { name: "Merano", code: "830005529", region: "Trentino-Alto Adige", is_excluded_italia_in_tour: true, exclusion_reason: "Province autonome de Bolzano" },
    { name: "Bressanone", code: "830005537", region: "Trentino-Alto Adige", is_excluded_italia_in_tour: true, exclusion_reason: "Province autonome de Bolzano" },
    { name: "Brennero", code: "830005527", region: "Trentino-Alto Adige", is_excluded_italia_in_tour: true, exclusion_reason: "Province autonome de Bolzano" },
    { name: "Bassano del Grappa", code: "830005779", region: "Veneto", is_excluded_italia_in_tour: true, exclusion_reason: "Ligne Trento–Bassano del Grappa" },

    // ─── Friuli Venezia Giulia ────────────────────────────────────────
    { name: "Trieste Centrale", code: "830005880", region: "Friuli Venezia Giulia" },
    { name: "Udine", code: "830005892", region: "Friuli Venezia Giulia" },
    { name: "Gorizia Centrale", code: "830005883", region: "Friuli Venezia Giulia" },

    // ─── Umbria ───────────────────────────────────────────────────────
    { name: "Perugia", code: "830006170", region: "Umbria" },
    { name: "Orvieto", code: "830006155", region: "Umbria" },
    { name: "Spoleto", code: "830006177", region: "Umbria" },
    { name: "Foligno", code: "830006174", region: "Umbria" },

    // ─── Marche ───────────────────────────────────────────────────────
    { name: "Ancona", code: "830006200", region: "Marche" },
    { name: "Pesaro", code: "830006106", region: "Marche" },

    // ─── Abruzzo ──────────────────────────────────────────────────────
    { name: "Pescara Centrale", code: "830007900", region: "Abruzzo" },
    { name: "L'Aquila", code: "830007800", region: "Abruzzo" },

    // ─── Molise ───────────────────────────────────────────────────────
    { name: "Campobasso", code: "830007449", region: "Molise" },

    // ─── Basilicata ───────────────────────────────────────────────────
    { name: "Potenza Centrale", code: "830007700", region: "Basilicata" },
    { name: "Matera", code: "830007716", region: "Basilicata" },
];

// ─── Italia in Tour Exclusion Zones ──────────────────────────────────────────

export const ITALIA_IN_TOUR_EXCLUSIONS = [
    {
        zone: "Cinque Terre",
        description: "Gares entre Levanto et La Spezia Centrale",
        stations: CINQUE_TERRE_STATIONS,
    },
    {
        zone: "Lombardie (Trenord)",
        description: "Tout le réseau régional de Lombardie est opéré par Trenord, non couvert",
        stations: ["Milano", "Bergamo", "Brescia", "Como", "Cremona", "Lecco", "Lodi", "Mantova", "Monza", "Pavia", "Sondrio", "Varese"],
    },
    {
        zone: "Province de Bolzano",
        description: "Lignes vers/depuis la province autonome de Bolzano",
        stations: BOLZANO_STATIONS,
    },
    {
        zone: "Ligne Trento–Bassano del Grappa",
        description: "Totalité de la ligne Trento–Bassano del Grappa et gares Bassano del Grappa",
        stations: TRENTO_BASSANO_STATIONS,
    },
    {
        zone: "Apulia Express",
        description: "Services Apulia Express en Pouilles",
        stations: [],
    },
    {
        zone: "Micotra (Trieste–Tarvisio)",
        description: "Trains Micotra sur la ligne Trieste Centrale–Tarvisio Boscoverde",
        stations: MICOTRA_STATIONS,
    },
];

/**
 * General rules for Italia in Tour validity.
 */
export const ITALIA_IN_TOUR_RULES = {
    valid_train_types: ["REG", "RV", "MET", "Leonardo Express"],
    invalid_with: ["Autres transporteurs (Trenord, etc.)", "1ère classe"],
    pass_3_days: { duration_days: 3, price_euros: 35 },
    pass_5_days: { duration_days: 5, price_euros: 59 },
    modifiable_until: "23h59 la veille",
    validity_after_purchase: "6 mois",
    refundable: false,
    nominative: true,
    transferable: false,
};

/**
 * Find an Italian station by name (case-insensitive substring match).
 */
export function findItalianStation(query: string): ItalianStation[] {
    const lowerQuery = query.toLowerCase();
    return ITALIAN_STATIONS.filter((s) => s.name.toLowerCase().includes(lowerQuery));
}

/**
 * Get Italian stations grouped by region.
 */
export function getItalianStationsByRegion(): Record<string, ItalianStation[]> {
    const grouped: Record<string, ItalianStation[]> = {};
    for (const station of ITALIAN_STATIONS) {
        if (!grouped[station.region]) grouped[station.region] = [];
        grouped[station.region].push(station);
    }
    return grouped;
}
