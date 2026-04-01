import { describe, it, expect, vi, beforeEach } from 'vitest';
import { checkItaliaInTourCoverage, calculateItaliaInTourValue, searchTrenitaliaRegional } from '../tools/trenitalia.js';
import * as httpUtils from '../utils/http.js';

vi.mock('../utils/http.js', () => {
    return {
        getTrenitaliaHttpClient: vi.fn(),
    };
});

describe('Trenitalia Tools', () => {
    let mockGet: ReturnType<typeof vi.fn>;
    let mockPost: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        mockGet = vi.fn();
        mockPost = vi.fn();
        (httpUtils.getTrenitaliaHttpClient as any).mockReturnValue({
            get: mockGet,
            post: mockPost,
        });
    });

    describe('checkItaliaInTourCoverage', () => {
        it('should allow normal regional connections', () => {
            const cov = checkItaliaInTourCoverage('Firenze Santa Maria Novella', 'Pisa Centrale');
            expect(cov.covered).toBe(true);
            expect(cov.reason).toBeUndefined();
        });

        it('should block Cinque Terre intra-zone travel', () => {
            const cov = checkItaliaInTourCoverage('Levanto', 'Monterosso');
            expect(cov.covered).toBe(false);
            expect(cov.reason).toContain('Cinque Terre');
        });

        it('should block Bolzano province travel', () => {
            const cov = checkItaliaInTourCoverage('Trento', 'Bolzano');
            expect(cov.covered).toBe(false);
            expect(cov.reason).toContain('Bolzano');
        });

        it('should block Trento-Bassano line travel', () => {
            const cov = checkItaliaInTourCoverage('Trento', 'Bassano del Grappa');
            expect(cov.covered).toBe(false);
            expect(cov.reason).toContain('Trento–Bassano');
        });
    });

    describe('searchTrenitaliaRegional', () => {
        it('should parse BFF solution response and apply IIT logic', async () => {
            // Mock station resolve
            mockGet.mockResolvedValueOnce([{ id: 'STFI', name: 'Firenze' }]);
            mockGet.mockResolvedValueOnce([{ id: 'STSI', name: 'Siena' }]);

            // Mock search
            mockPost.mockResolvedValueOnce({
                solutions: [
                    {
                        trains: [{ trainName: 'RV 3020', trainCategory: 'Regionale Veloce' }],
                        departureTime: '2026-04-05T08:10:00.000',
                        arrivalTime: '2026-04-05T09:40:00.000',
                        duration: '01:30',
                        price: { amount: 10.90 }
                    }
                ]
            });

            const results = await searchTrenitaliaRegional({
                origin_station: 'Firenze',
                destination_station: 'Siena',
                date: '2026-04-05',
            });

            expect(results).toHaveLength(1);
            expect(results[0].train_number).toBe('RV 3020');
            expect(results[0].departure_time).toBe('08:10');
            expect(results[0].duration_minutes).toBe(90);
            expect(results[0].price_euros).toBe(10.90);
            expect(results[0].italia_in_tour_valid).toBe(true);
        });
    });

    describe('calculateItaliaInTourValue', () => {
        it('should detect when pass is profitable', async () => {
            // Mock search results to return high prices
            mockGet.mockResolvedValue([]); // Fallback will use the name
            mockPost.mockResolvedValue({
                solutions: [
                    {
                        trains: [{ trainName: 'R 100', trainCategory: 'Regionale' }],
                        departureTime: '2026-04-05T08:00:00.000',
                        arrivalTime: '2026-04-05T09:00:00.000',
                        price: { amount: 25.00 } // High price per leg
                    }
                ]
            });

            const value = await calculateItaliaInTourValue({
                itinerary: [
                    { origin: 'Firenze', destination: 'Siena', date: '2026-04-05' },
                    { origin: 'Siena', destination: 'Pisa', date: '2026-04-06' }
                ],
                pass_type: '3_DAYS' // Costs 35€
            });

            // 2 * 25€ = 50€ individual cost. Pass = 35€. Savings = 15€.
            expect(value.total_without_pass).toBe(50.00);
            expect(value.pass_cost).toBe(35.00);
            expect(value.total_with_pass).toBe(35.00); // 35 pass + 0 extra since both covered
            expect(value.savings).toBe(15.00);
            expect(value.recommendation).toContain('recommandé');
        });

        it('should account for uncovered legs in pass value calculation', async () => {
            mockGet.mockResolvedValue([]); // Fallback will use the name
            // Siena to Pisa - Covered, mock price 10
            mockPost.mockResolvedValueOnce({
                solutions: [{ trains: [{ trainCategory: 'Regionale' }], price: { amount: 10.00 } }]
            });
            // Levanto to Monterosso - Uncovered (Cinque Terre), mock price 5
            mockPost.mockResolvedValueOnce({
                solutions: [{ trains: [{ trainCategory: 'Regionale' }], price: { amount: 5.00 } }]
            });

            const value = await calculateItaliaInTourValue({
                itinerary: [
                    { origin: 'Siena', destination: 'Pisa', date: '2026-04-05' },
                    { origin: 'Levanto', destination: 'Monterosso', date: '2026-04-06' }
                ],
                pass_type: '3_DAYS'
            });

            // Total without = 10 + 5 = 15
            expect(value.total_without_pass).toBe(15.00);
            // Pass costs 35. Uncovered leg (Cinque Terre) costs 5. Total with = 35 + 5 = 40.
            expect(value.total_with_pass).toBe(40.00);
            // Savings = 15 - 40 = -25
            expect(value.savings).toBe(-25.00);
            expect(value.recommendation).toContain("pas rentable");
        });
    });
});
