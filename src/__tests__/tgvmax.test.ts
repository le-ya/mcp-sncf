import { describe, it, expect, vi, beforeEach } from 'vitest';
import { searchTgvMaxTrains, searchTgvMaxFlexible, getSncfStations } from '../tools/tgvmax.js';
import * as httpUtils from '../utils/http.js';
import { SNCF_STATIONS } from '../resources/stations-sncf.js';

// Mock the HTTP client
vi.mock('../utils/http.js', () => {
    return {
        getSncfHttpClient: vi.fn(),
    };
});

describe('TGV Max Tools', () => {
    let mockGet: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        mockGet = vi.fn();
        (httpUtils.getSncfHttpClient as any).mockReturnValue({
            get: mockGet,
        });
    });

    describe('searchTgvMaxTrains', () => {
        it('should fetch and deduplicate trains', async () => {
            mockGet.mockResolvedValueOnce({
                nhits: 3,
                records: [
                    {
                        fields: {
                            train_no: '6607',
                            heure_depart: '09:00',
                            heure_arrivee: '10:56',
                            origine: 'PARIS (intramuros)',
                            destination: 'LYON (intramuros)',
                            od_happy_card: 'OUI',
                        },
                    },
                    {
                        fields: {
                            train_no: '6607',
                            heure_depart: '09:00', // Duplicate
                            heure_arrivee: '10:56',
                            origine: 'PARIS (intramuros)',
                            destination: 'LYON (intramuros)',
                            od_happy_card: 'OUI',
                        },
                    },
                    {
                        fields: {
                            train_no: '6609',
                            heure_depart: '11:00',
                            heure_arrivee: '12:56',
                            origine: 'PARIS (intramuros)',
                            destination: 'LYON (intramuros)',
                            od_happy_card: 'NON',
                            axe: 'TGV INOUI'
                        },
                    },
                ],
            });

            const trains = await searchTgvMaxTrains({
                origin_station: 'Paris',
                destination_station: 'Lyon',
                date: '2026-04-05',
                subscription_type: 'MAX_JEUNE',
            });

            expect(trains).toHaveLength(2);
            expect(trains[0].train_number).toBe('6607');
            expect(trains[0].price_euros).toBe(0);
            expect(trains[0].available_tgvmax).toBe(true);

            expect(trains[1].train_number).toBe('6609');
            expect(trains[1].price_euros).toBeGreaterThan(0);
            expect(trains[1].available_tgvmax).toBe(false);
            expect(trains[1].train_type).toBe('TGV INOUI');
        });

        it('should filter by min_departure_time', async () => {
            mockGet.mockResolvedValueOnce({
                nhits: 2,
                records: [
                    { fields: { train_no: '1', heure_depart: '08:00', heure_arrivee: '09:00', origine: 'A', destination: 'B', od_happy_card: 'OUI' } },
                    { fields: { train_no: '2', heure_depart: '10:00', heure_arrivee: '11:00', origine: 'A', destination: 'B', od_happy_card: 'OUI' } },
                ],
            });

            const trains = await searchTgvMaxTrains({
                origin_station: 'A',
                destination_station: 'B',
                date: '2026-04-05',
                subscription_type: 'MAX_JEUNE',
                min_departure_time: '09:00',
            });

            expect(trains).toHaveLength(1);
            expect(trains[0].train_number).toBe('2');
        });
    });

    describe('searchTgvMaxFlexible', () => {
        it('should throw if date range exceeds 30 days', async () => {
            await expect(
                searchTgvMaxFlexible({
                    origin_station: 'A',
                    destination_station: 'B',
                    date_from: '2026-04-01',
                    date_to: '2026-05-05',
                    subscription_type: 'MAX_JEUNE',
                })
            ).rejects.toThrow('dépasser 30 jours');
        });

        it('should aggregate trains over multiple days', async () => {
            // Day 1: 1 train
            mockGet.mockResolvedValueOnce({
                nhits: 1,
                records: [
                    { fields: { train_no: '1', heure_depart: '10:00', heure_arrivee: '11:00', origine: 'A', destination: 'B', od_happy_card: 'OUI' } },
                ],
            });
            // Day 2: Error (should be skipped)
            mockGet.mockRejectedValueOnce(new Error('API Down'));
            // Day 3: 1 train
            mockGet.mockResolvedValueOnce({
                nhits: 1,
                records: [
                    { fields: { train_no: '2', heure_depart: '12:00', heure_arrivee: '13:00', origine: 'A', destination: 'B', od_happy_card: 'OUI' } },
                ],
            });

            const results = await searchTgvMaxFlexible({
                origin_station: 'A',
                destination_station: 'B',
                date_from: '2026-04-01',
                date_to: '2026-04-03',
                subscription_type: 'MAX_JEUNE',
            });

            expect(results).toHaveLength(2);
            expect(results[0].date).toBe('2026-04-01');
            expect(results[0].train_count).toBe(1);
            expect(results[1].date).toBe('2026-04-03');
            expect(results[1].train_count).toBe(1);
        });
    });

    describe('getSncfStations', () => {
        it('should merge API dynamic stations with static list', async () => {
            // Mock origin stations API
            mockGet.mockResolvedValueOnce({
                results: [{ name: 'NEW DYNAMIC STATION' }],
            });
            // Mock destination stations API
            mockGet.mockResolvedValueOnce({
                results: [{ name: 'PARIS (intramuros)' }, { name: 'ANOTHER STATION' }],
            });

            const stations = await getSncfStations();

            // Should contain all static stations
            expect(stations.length).toBeGreaterThanOrEqual(SNCF_STATIONS.length);

            // Should contain the new dynamic ones
            expect(stations).toContainEqual({ name: 'NEW DYNAMIC STATION', region: 'Autre' });
            expect(stations).toContainEqual({ name: 'ANOTHER STATION', region: 'Autre' });
        });

        it('should fallback to static list on API error', async () => {
            mockGet.mockRejectedValue(new Error('Network Error'));
            const stations = await getSncfStations();
            expect(stations).toEqual(SNCF_STATIONS);
        });
    });
});
