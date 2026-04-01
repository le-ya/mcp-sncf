import { describe, it, expect, vi } from 'vitest';
import { findBestDepartureDate, planVacationItinerary } from '../tools/planner.js';
import * as tgvmax from '../tools/tgvmax.js';
import * as trenitalia from '../tools/trenitalia.js';

vi.mock('../tools/tgvmax.js');
vi.mock('../tools/trenitalia.js');

describe('Planner Tools', () => {
    describe('findBestDepartureDate', () => {
        it('should select the date with the most train options that fits the trip duration', async () => {
            vi.mocked(tgvmax.searchTgvMaxFlexible).mockResolvedValue([
                { date: '2026-04-01', train_count: 1, trains: [] },
                { date: '2026-04-02', train_count: 5, trains: [] }, // Best!
                { date: '2026-04-08', train_count: 10, trains: [] }, // Too late for a 4-day trip ending on the 10th
            ]);

            const best = await findBestDepartureDate({
                origin: 'Paris',
                destination: 'Lyon',
                date_range_start: '2026-04-01',
                date_range_end: '2026-04-10',
                subscription_type: 'MAX_JEUNE',
                min_days_at_destination: 4
            });

            expect(best).not.toBeNull();
            expect(best?.date).toBe('2026-04-02');
        });

        it('should return null if no dates fit the minimum stay requirement', async () => {
            vi.mocked(tgvmax.searchTgvMaxFlexible).mockResolvedValue([
                { date: '2026-04-08', train_count: 10, trains: [] },
            ]);

            const best = await findBestDepartureDate({
                origin: 'Paris',
                destination: 'Lyon',
                date_range_start: '2026-04-01',
                date_range_end: '2026-04-10',
                subscription_type: 'MAX_JEUNE',
                min_days_at_destination: 4 // Must leave by the 6th to have 4 full days
            });

            expect(best).toBeNull();
        });
    });

    describe('planVacationItinerary', () => {
        it('should construct a mixed TGV/Trenitalia itinerary', async () => {
            vi.mocked(tgvmax.searchTgvMaxFlexible).mockResolvedValue([
                {
                    date: '2026-04-01',
                    train_count: 1,
                    trains: [{
                        train_number: '6001', departure_time: '10:00', arrival_time: '15:00',
                        origin: 'PARIS', destination: 'NICE VILLE', date: '2026-04-01',
                        available_tgvmax: true, price_euros: 0, train_type: 'TGV INOUI'
                    }]
                }
            ]);

            vi.mocked(trenitalia.searchTrenitaliaRegional).mockResolvedValue([
                {
                    train_number: 'R 100', train_type: 'REG', departure_time: '08:00', arrival_time: '10:00',
                    origin: 'Ventimiglia', destination: 'Genova', duration_minutes: 120, price_euros: 10, italia_in_tour_valid: true
                }
            ]);

            const itineraries = await planVacationItinerary({
                departure_city: 'PARIS',
                vacation_duration_days: 3,
                travel_dates: {
                    earliest_start: '2026-04-01',
                    latest_end: '2026-04-05'
                },
                subscription_type: 'MAX_JEUNE',
                include_italy: true,
                flexibility: 'FLEXIBLE'
            });

            expect(itineraries).toHaveLength(1);
            const itin = itineraries[0];
            expect(itin.days).toHaveLength(3); // 3 day vacation

            // Day 1: TGV Max to Nice
            expect(itin.days[0].travel?.operator).toContain('SNCF');
            expect(itin.days[0].travel?.price_euros).toBe(0); // Free with TGV Max

            // Day 2: Trenitalia to Genova
            expect(itin.days[1].travel?.operator).toBe('TRENITALIA');
            expect(itin.days[1].travel?.card_used).toBe('ITALIA_IN_TOUR');

            // Cost should include the 35€ pass
            expect(itin.cost_breakdown.italia_in_tour_cost).toBe(35);
            expect(itin.total_cost_euros).toBe(35);
        });
    });
});
