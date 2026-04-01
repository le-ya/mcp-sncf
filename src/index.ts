import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
    ListResourcesRequestSchema,
    ReadResourceRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

import { searchTgvMaxTrains, searchTgvMaxFlexible, getSncfStations } from "./tools/tgvmax.js";
import { searchTrenitaliaRegional, checkItaliaInTourCoverage, calculateItaliaInTourValue } from "./tools/trenitalia.js";
import { planVacationItinerary, findBestDepartureDate } from "./tools/planner.js";
import { ITALIA_IN_TOUR_EXCLUSIONS } from "./resources/stations-it.js";
import type { SubscriptionType, PassType } from "./utils/types.js";

// ─── Setup MCP Server ────────────────────────────────────────────────────────

const server = new Server(
    {
        name: "planner-vacances-ferroviaires",
        version: "1.0.0",
    },
    {
        capabilities: {
            tools: {},
            resources: {},
        },
    }
);

// ─── Register Resources ──────────────────────────────────────────────────────

server.setRequestHandler(ListResourcesRequestSchema, async () => {
    return {
        resources: [
            {
                uri: "resource://sncf/stations",
                name: "SNCF TGV Max Stations",
                description: "Liste des gares SNCF compatibles TGV Max avec leurs codes UIC et régions.",
                mimeType: "application/json",
            },
            {
                uri: "resource://trenitalia/stations",
                name: "Trenitalia Regional Stations",
                description: "Liste des principales gares du réseau régional italien.",
                mimeType: "application/json",
            },
            {
                uri: "resource://trenitalia/italia-in-tour/exclusions",
                name: "Italia in Tour Exclusions",
                description: "Zones et lignes exclues du pass Italia in Tour.",
                mimeType: "application/json",
            },
            {
                uri: "resource://planner/popular-itineraries",
                name: "Popular Railway Itineraries",
                description: "10 itinéraires populaires pré-calculés combinant TGV Max et Trenitalia.",
                mimeType: "application/json",
            }
        ],
    };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    switch (request.params.uri) {
        case "resource://sncf/stations": {
            const stations = await getSncfStations();
            return {
                contents: [{ uri: request.params.uri, mimeType: "application/json", text: JSON.stringify(stations, null, 2) }]
            };
        }
        case "resource://trenitalia/stations": {
            // Lazy load to avoid circular deps with resources if needed, or import directly
            const { ITALIAN_STATIONS } = await import("./resources/stations-it.js");
            return {
                contents: [{ uri: request.params.uri, mimeType: "application/json", text: JSON.stringify(ITALIAN_STATIONS, null, 2) }]
            };
        }
        case "resource://trenitalia/italia-in-tour/exclusions": {
            return {
                contents: [{ uri: request.params.uri, mimeType: "application/json", text: JSON.stringify(ITALIA_IN_TOUR_EXCLUSIONS, null, 2) }]
            };
        }
        case "resource://planner/popular-itineraries": {
            const itineraries = [
                { title: "Paris → Barcelone (via TGV Max)", duration_days: 7, best_months: ["May", "September"] },
                { title: "Marseille → Rome (via Nice & Vintimille)", duration_days: 10, best_months: ["April", "October"] }
            ];
            return {
                contents: [{ uri: request.params.uri, mimeType: "application/json", text: JSON.stringify(itineraries, null, 2) }]
            };
        }
        default:
            throw new Error(`Resource not found: ${request.params.uri}`);
    }
});

// ─── Register Tools ──────────────────────────────────────────────────────────

server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            // SNCF Tools
            {
                name: "search_tgvmax_trains",
                description: "Recherche les trains SNCF (TGV, Intercités, Nuit, TER) et estime les prix. Si la carte TGV Max s'applique, le prix sera de 0€.",
                inputSchema: {
                    type: "object",
                    properties: {
                        origin_station: { type: "string" },
                        destination_station: { type: "string" },
                        date: { type: "string", description: "Format YYYY-MM-DD" },
                        subscription_type: { type: "string", enum: ["MAX_JEUNE", "MAX_SENIOR", "NONE"] },
                        min_departure_time: { type: "string", description: "Format HH:MM (optionnel)" },
                        max_departure_time: { type: "string", description: "Format HH:MM (optionnel)" },
                        only_free: { type: "boolean", description: "Si true, ne retourne que les trains à 0€ TGV Max" }
                    },
                    required: ["origin_station", "destination_station", "date", "subscription_type"]
                }
            },
            {
                name: "search_tgvmax_flexible",
                description: "Recherche des trains à 0€ sur une plage de dates (utile pour planifier des vacances flexibles).",
                inputSchema: {
                    type: "object",
                    properties: {
                        origin_station: { type: "string" },
                        destination_station: { type: "string" },
                        date_from: { type: "string", description: "Format YYYY-MM-DD" },
                        date_to: { type: "string", description: "Format YYYY-MM-DD (max 30 jours après date_from)" },
                        subscription_type: { type: "string", enum: ["MAX_JEUNE", "MAX_SENIOR"] }
                    },
                    required: ["origin_station", "destination_station", "date_from", "date_to", "subscription_type"]
                }
            },
            {
                name: "get_sncf_stations",
                description: "Retourne la liste des gares SNCF desservies par TGV Max avec leurs codes UIC.",
                inputSchema: { type: "object", properties: {} }
            },
            // Trenitalia Tools
            {
                name: "search_trenitalia_regional",
                description: "Recherche les trains régionaux Trenitalia entre deux gares italiennes.",
                inputSchema: {
                    type: "object",
                    properties: {
                        origin_station: { type: "string" },
                        destination_station: { type: "string" },
                        date: { type: "string", description: "Format YYYY-MM-DD" },
                        check_italia_in_tour: { type: "boolean", description: "true = vérifier la compatibilité pass (défaut true)" }
                    },
                    required: ["origin_station", "destination_station", "date"]
                }
            },
            {
                name: "check_italia_in_tour_coverage",
                description: "Vérifie si un trajet est couvert par le pass Italia in Tour, en tenant compte des exclusions officielles.",
                inputSchema: {
                    type: "object",
                    properties: {
                        origin_station: { type: "string" },
                        destination_station: { type: "string" }
                    },
                    required: ["origin_station", "destination_station"]
                }
            },
            {
                name: "calculate_italia_in_tour_value",
                description: "Compare le coût d'un séjour avec et sans le pass Italia in Tour pour aider l'IA à recommander ou non l'achat.",
                inputSchema: {
                    type: "object",
                    properties: {
                        itinerary: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    origin: { type: "string" },
                                    destination: { type: "string" },
                                    date: { type: "string" }
                                },
                                required: ["origin", "destination", "date"]
                            }
                        },
                        pass_type: { type: "string", enum: ["3_DAYS", "5_DAYS"] }
                    },
                    required: ["itinerary", "pass_type"]
                }
            },
            // Planner Tools
            {
                name: "plan_vacation_itinerary",
                description: "Génère un ou plusieurs itinéraires de vacances optimisés en combinant TGV Max et Italia in Tour.",
                inputSchema: {
                    type: "object",
                    properties: {
                        departure_city: { type: "string" },
                        vacation_duration_days: { type: "number" },
                        travel_dates: {
                            type: "object",
                            properties: {
                                earliest_start: { type: "string" },
                                latest_end: { type: "string" }
                            },
                            required: ["earliest_start", "latest_end"]
                        },
                        interests: { type: "array", items: { type: "string" } },
                        budget_transport_max: { type: "number" },
                        subscription_type: { type: "string", enum: ["MAX_JEUNE", "MAX_SENIOR", "NONE"] },
                        include_italy: { type: "boolean" },
                        preferred_regions: { type: "array", items: { type: "string" } },
                        flexibility: { type: "string", enum: ["FIXED", "FLEXIBLE"] }
                    },
                    required: ["departure_city", "vacation_duration_days", "travel_dates", "subscription_type"]
                }
            },
            {
                name: "find_best_departure_date",
                description: "Pour un itinéraire donné, trouve la fenêtre de dates optimale maximisant les trains TGV Max disponibles.",
                inputSchema: {
                    type: "object",
                    properties: {
                        origin: { type: "string" },
                        destination: { type: "string" },
                        date_range_start: { type: "string" },
                        date_range_end: { type: "string" },
                        subscription_type: { type: "string", enum: ["MAX_JEUNE", "MAX_SENIOR"] },
                        min_days_at_destination: { type: "number" }
                    },
                    required: ["origin", "destination", "date_range_start", "date_range_end", "subscription_type", "min_days_at_destination"]
                }
            }
        ],
    };
});

// ─── Execute Tools ───────────────────────────────────────────────────────────

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    try {
        switch (request.params.name) {
            // SNCF
            case "search_tgvmax_trains": {
                const args = request.params.arguments as any;
                const res = await searchTgvMaxTrains(args);
                return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
            }
            case "search_tgvmax_flexible": {
                const args = request.params.arguments as any;
                const res = await searchTgvMaxFlexible(args);
                return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
            }
            case "get_sncf_stations": {
                const res = await getSncfStations();
                return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
            }

            // Trenitalia
            case "search_trenitalia_regional": {
                const args = request.params.arguments as any;
                const res = await searchTrenitaliaRegional(args);
                return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
            }
            case "check_italia_in_tour_coverage": {
                const args = request.params.arguments as any;
                const res = checkItaliaInTourCoverage(args.origin_station, args.destination_station);
                return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
            }
            case "calculate_italia_in_tour_value": {
                const args = request.params.arguments as any;
                const res = await calculateItaliaInTourValue(args);
                return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
            }

            // Planner
            case "plan_vacation_itinerary": {
                const args = request.params.arguments as any;
                const res = await planVacationItinerary(args);
                return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
            }
            case "find_best_departure_date": {
                const args = request.params.arguments as any;
                const res = await findBestDepartureDate(args);
                return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
            }

            default:
                throw new Error(`Unknown tool: ${request.params.name}`);
        }
    } catch (error) {
        return {
            content: [{ type: "text", text: `Error executing ${request.params.name}: ${error instanceof Error ? error.message : String(error)}` }],
            isError: true,
        };
    }
});

// ─── Start Server ────────────────────────────────────────────────────────────

async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Rail Vacation Planner MCP Server connected via stdio.");
}

main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
});
