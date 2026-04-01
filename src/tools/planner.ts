import { searchTgvMaxFlexible, searchTgvMaxTrains } from "./tgvmax.js";
import { searchTrenitaliaRegional, calculateItaliaInTourValue } from "./trenitalia.js";
import type {
    Itinerary,
    SubscriptionType,
    Flexibility,
    DayPlan,
    TravelSegment,
    CostBreakdown
} from "../utils/types.js";

export interface PlanItineraryParams {
    departure_city: string;
    vacation_duration_days: number;
    travel_dates: {
        earliest_start: string; // YYYY-MM-DD
        latest_end: string;     // YYYY-MM-DD
    };
    interests?: string[];
    budget_transport_max?: number;
    subscription_type: SubscriptionType | "NONE";
    include_italy?: boolean;
    preferred_regions?: string[];
    flexibility?: Flexibility; // Default to FLEXIBLE
}

export interface FindBestDepartureParams {
    origin: string;
    destination: string;
    date_range_start: string;
    date_range_end: string;
    subscription_type: SubscriptionType;
    min_days_at_destination: number;
}

/**
 * Orchestrates API calls to generate an optimized vacation itinerary.
 */
export async function planVacationItinerary(params: PlanItineraryParams): Promise<Itinerary[]> {
    const isFlexible = params.flexibility !== "FIXED";
    const useTgvMax = params.subscription_type !== "NONE";

    const itineraries: Itinerary[] = [];

    // Very simplified mockup logic for demonstration of the MCP.
    // In a robust implementation, this would explore a graph of possible connections.

    if (useTgvMax && isFlexible) {
        try {
            // Find the best day to leave the departure city towards a hub
            const hub = params.include_italy ? "NICE VILLE" : "LYON (intramuros)";

            const flexResults = await searchTgvMaxFlexible({
                origin_station: params.departure_city,
                destination_station: hub,
                date_from: params.travel_dates.earliest_start,
                date_to: params.travel_dates.latest_end,
                subscription_type: params.subscription_type as SubscriptionType
            });

            if (flexResults.length > 0) {
                // Pick the first available day for departure
                const depDay = flexResults[0];
                const tgvTrain = depDay.trains[0];

                const days: DayPlan[] = [];
                const cost_breakdown: CostBreakdown = {
                    tgvmax_savings: 70, // Estimated savings vs normal ticket
                    italia_in_tour_cost: 0,
                    other_transport: 0
                };

                // Day 1: Travel to Hub
                days.push({
                    day_number: 1,
                    date: depDay.date,
                    location: hub,
                    travel: {
                        from: tgvTrain.origin,
                        to: tgvTrain.destination,
                        departure_time: tgvTrain.departure_time,
                        arrival_time: tgvTrain.arrival_time,
                        train_number: tgvTrain.train_number,
                        operator: "SNCF",
                        price_euros: tgvTrain.price_euros || 0,
                        card_used: tgvTrain.available_tgvmax ? "TGVMAX" : "NONE"
                    },
                    suggested_activities: ["Arrivée et installation", "Découverte du centre-ville"]
                });

                let totalCost = tgvTrain.price_euros || 0;
                cost_breakdown.other_transport += totalCost;
                let title = `Escapade à ${hub}`;

                // If Italy is included, add a Trenitalia leg
                if (params.include_italy) {
                    title = `Circuit Riviera France-Italie (via ${hub})`;

                    // Next day, travel from Hub to an Italian destination
                    const dateObj = new Date(depDay.date);
                    dateObj.setDate(dateObj.getDate() + 1);
                    const italyDateStr = dateObj.toISOString().split("T")[0];

                    // For simplicity, hardcode a search from Ventimiglia (border) to Genova
                    try {
                        const itTrains = await searchTrenitaliaRegional({
                            origin_station: "Ventimiglia",
                            destination_station: "Genova Piazza Principe",
                            date: italyDateStr,
                            check_italia_in_tour: true
                        });

                        if (itTrains.length > 0) {
                            const itTrain = itTrains[0];

                            // We simulate buying the 3-day pass since we're traveling in Italy
                            cost_breakdown.italia_in_tour_cost = 35;
                            totalCost += 35;

                            days.push({
                                day_number: 2,
                                date: italyDateStr,
                                location: "Genova",
                                travel: {
                                    from: "Ventimiglia",
                                    to: itTrain.destination,
                                    departure_time: itTrain.departure_time,
                                    arrival_time: itTrain.arrival_time,
                                    train_number: itTrain.train_number,
                                    operator: "TRENITALIA",
                                    price_euros: itTrain.price_euros || 0,
                                    card_used: "ITALIA_IN_TOUR"
                                },
                                suggested_activities: ["Trajet côtier Panoramique", "Visite des Palazzi dei Rolli"]
                            });
                        }
                    } catch (e) {
                        console.warn("Could not find Trenitalia connection", e);
                    }
                }

                // Add remaining filler days
                for (let i = days.length + 1; i <= params.vacation_duration_days; i++) {
                    const d = new Date(days[days.length - 1].date);
                    d.setDate(d.getDate() + 1);
                    days.push({
                        day_number: i,
                        date: d.toISOString().split("T")[0],
                        location: days[days.length - 1].location,
                        travel: null,
                        suggested_activities: ["Exploration libre", "Gastronomie locale"]
                    });
                }

                itineraries.push({
                    itinerary_id: `itin-${Date.now()}`,
                    title,
                    total_cost_euros: totalCost,
                    cost_breakdown,
                    days,
                    notes: [
                        "Itinéraire généré en fonction des disponibilités TGV Max à 0€.",
                        params.include_italy ? "Inclut le pass Italia in Tour 3 jours (35€) pour l'Italie." : ""
                    ].filter(Boolean)
                });
            }
        } catch (e) {
            throw new Error(`Erreur lors de la planification: ${e instanceof Error ? e.message : String(e)}`);
        }
    }

    // Fallback / mock itinerary if no results found
    if (itineraries.length === 0) {
        itineraries.push({
            itinerary_id: "itin-fallback",
            title: "Plan de secours (Aucun TGV Max 0€ trouvé)",
            total_cost_euros: 0,
            cost_breakdown: { tgvmax_savings: 0, italia_in_tour_cost: 0, other_transport: 0 },
            days: [],
            notes: ["Essayez d'élargir vos dates ou de changer de ville de départ."]
        });
    }

    return itineraries;
}

/**
 * Finds the best departure date based on TGV Max availability.
 */
export async function findBestDepartureDate(params: FindBestDepartureParams): Promise<{ date: string; trains: any[] } | null> {
    const flexResults = await searchTgvMaxFlexible({
        origin_station: params.origin,
        destination_station: params.destination,
        date_from: params.date_range_start,
        date_to: params.date_range_end,
        subscription_type: params.subscription_type
    });

    if (flexResults.length === 0) return null;

    // We want a date that allows at least `min_days_at_destination` before the end of the range.
    const maxAllowedDepDate = new Date(params.date_range_end);
    maxAllowedDepDate.setDate(maxAllowedDepDate.getDate() - params.min_days_at_destination);

    // Sort by number of available trains (most options = best flexibility)
    const sorted = flexResults
        .filter(r => new Date(r.date) <= maxAllowedDepDate)
        .sort((a, b) => b.train_count - a.train_count);

    if (sorted.length === 0) return null;

    return {
        date: sorted[0].date,
        trains: sorted[0].trains
    };
}
