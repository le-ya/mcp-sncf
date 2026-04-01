// ─── Enums ───────────────────────────────────────────────────────────────────

export type SubscriptionType = "MAX_JEUNE" | "MAX_SENIOR";
export type PassType = "3_DAYS" | "5_DAYS";
export type Operator = "SNCF" | "TRENITALIA";
export type CardUsed = "TGVMAX" | "ITALIA_IN_TOUR" | "NONE";
export type Flexibility = "FIXED" | "FLEXIBLE";

// ─── SNCF Types ──────────────────────────────────────────────────────────────

export interface SncfStation {
    name: string;
    uic_code?: string;
    region?: string;
    latitude?: number;
    longitude?: number;
}

export interface SncfTrain {
    train_number: string;
    train_type: string;     // TGV, INTERCITES, INTERCITES DE NUIT, TER (estimé)
    departure_time: string; // HH:MM
    arrival_time: string;   // HH:MM
    origin: string;
    destination: string;
    date: string;           // YYYY-MM-DD
    price_euros: number;
    available_tgvmax: boolean;
}

export interface OpenDataRecord {
    date?: string;
    origine?: string;
    destination?: string;
    train_no?: string;
    heure_depart?: string;
    heure_arrivee?: string;
    od_happy_card?: string;
    axe?: string;
}

/** v1 API response wrapper */
export interface OpenDataV1Response {
    nhits: number;
    records: Array<{ fields: OpenDataRecord }>;
}

/** v2 API aggregation response */
export interface OpenDataV2AggResponse {
    total_count?: number;
    results: Array<{ name?: string }>;
}

// ─── Trenitalia Types ────────────────────────────────────────────────────────

export interface ItalianStation {
    name: string;
    code?: string;
    region: string;
    is_excluded_italia_in_tour?: boolean;
    exclusion_reason?: string;
}

export interface TrenitaliaTrainResult {
    train_number: string;
    train_type: string;       // REG, RV, MET, IC, etc.
    departure_time: string;
    arrival_time: string;
    origin: string;
    destination: string;
    duration_minutes: number;
    price_euros?: number;
    italia_in_tour_valid: boolean;
}

export interface ItaliaInTourCoverage {
    covered: boolean;
    reason?: string;
}

export interface ItaliaInTourValue {
    total_without_pass: number;
    pass_cost: number;
    total_with_pass: number;
    savings: number;
    recommendation: string;
    itinerary_details: Array<{
        origin: string;
        destination: string;
        date: string;
        price_without_pass: number;
        covered_by_pass: boolean;
    }>;
}

// ─── Planner Types ───────────────────────────────────────────────────────────

export interface TravelSegment {
    from: string;
    to: string;
    departure_time: string;
    arrival_time: string;
    train_number: string;
    operator: Operator;
    price_euros: number;
    card_used: CardUsed;
}

export interface DayPlan {
    day_number: number;
    date: string;
    location: string;
    travel: TravelSegment | null;
    suggested_activities?: string[];
}

export interface CostBreakdown {
    tgvmax_savings: number;
    italia_in_tour_cost: number;
    other_transport: number;
}

export interface Itinerary {
    itinerary_id: string;
    title: string;
    total_cost_euros: number;
    cost_breakdown: CostBreakdown;
    days: DayPlan[];
    notes: string[];
}

export interface FlexibleSearchResult {
    date: string;
    train_count: number;
    first_departure?: string;
    last_departure?: string;
    trains: SncfTrain[];
}

// ─── Cache Types ─────────────────────────────────────────────────────────────

export interface CacheEntry<T> {
    data: T;
    timestamp: number;
    ttl_ms: number;
}
