import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FleetInductionPage } from './FleetInductionPage';
import * as aircraftModelsApi from '../api/aircraftModelsApi';
import * as fleetApi from '../api/fleetApi';
import type { AircraftModel } from '../types/aircraftModel';

vi.mock('../api/aircraftModelsApi', () => ({
  fetchAircraftModels: vi.fn(),
}));

vi.mock('../api/fleetApi', () => ({
  inductAircraft: vi.fn(),
}));

const mockModels = [
  { id: 1, name: 'Rafale F3R', manufacturer: 'Dassault' },
  { id: 2, name: 'F-16V Viper', manufacturer: 'Lockheed Martin' },
] as AircraftModel[];

describe('FleetInductionPage (T-212)', () => {
  const onNavigate = vi.fn();
  const engineerUser = { username: 'admin_engineer', role: 'FLEET_ENGINEER' as const };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(aircraftModelsApi.fetchAircraftModels).mockResolvedValue(mockModels);
  });

  it('εμφανίζει μήνυμα μη εξουσιοδοτημένης πρόσβασης όταν ο ρόλος δεν είναι FLEET_ENGINEER', () => {
    render(
      <FleetInductionPage
        currentUser={{ username: 'admin_procurement', role: 'PROCUREMENT_OFFICER' }}
        onNavigate={onNavigate}
      />
    );

    expect(
      screen.getByText(/μη εξουσιοδοτημένη|πρόσβαση|δικαιώματα/i)
    ).toBeInTheDocument();
  });

  it('φορτώνει τα μοντέλα αεροσκαφών από το API στο dropdown', async () => {
    render(<FleetInductionPage currentUser={engineerUser} onNavigate={onNavigate} />);

    expect(await screen.findByRole('option', { name: /Rafale F3R/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /F-16V Viper/i })).toBeInTheDocument();
    expect(aircraftModelsApi.fetchAircraftModels).toHaveBeenCalledTimes(1);
  });

  it('εμφανίζει σφάλματα validation όταν υποβληθεί η φόρμα με κενά πεδία', async () => {
    render(<FleetInductionPage currentUser={engineerUser} onNavigate={onNavigate} />);

    await screen.findByRole('option', { name: /Rafale F3R/i });

    fireEvent.click(screen.getByRole('button', { name: /Ένταξη Αεροσκάφους/i }));

    expect(fleetApi.inductAircraft).not.toHaveBeenCalled();
    expect(
      screen.getByText(/Ο σειριακός αριθμός \(Serial Number\) είναι υποχρεωτικός\./i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Επιλέξτε μοντέλο αεροσκάφους από τη λίστα\./i)).toBeInTheDocument();
  });

  it('υποβάλλει επιτυχώς νέο αεροσκάφος (201) και εμφανίζει success banner', async () => {
    vi.mocked(fleetApi.inductAircraft).mockResolvedValue({
      id: 1,
      serialNumber: 'HAF-410',
      modelId: 1,
      modelName: 'Rafale F3R',
      manufacturer: 'Dassault',
      status: 'FLIGHT_READY',
      totalFlightHours: 0,
      inductionDate: '2026-12-28',
      notes: 'Αρχική παράδοση',
      createdAt: '2026-12-28T15:00:00Z',
      updatedAt: '2026-12-28T15:00:00Z',
    });

    render(<FleetInductionPage currentUser={engineerUser} onNavigate={onNavigate} />);
    await screen.findByRole('option', { name: /Rafale F3R/i });

    fireEvent.change(screen.getByPlaceholderText(/HAF-410/i), {
      target: { value: 'HAF-410' },
    });
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: '1' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Ένταξη Αεροσκάφους/i }));

    await waitFor(() => {
      expect(fleetApi.inductAircraft).toHaveBeenCalledTimes(1);
    });

    expect(
      await screen.findByText(/HAF-410 εντάχθηκε επιτυχώς/i)
    ).toBeInTheDocument();
  });

  it('χειρίζεται σφάλμα διπλοεγγραφής (409 Conflict) για ίδιο Serial Number', async () => {
    vi.mocked(fleetApi.inductAircraft).mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          code: 'DUPLICATE_SERIAL_NUMBER',
          message: 'Υπάρχει ήδη αεροσκάφος με αυτό το Serial Number.',
        },
      },
    });

    render(<FleetInductionPage currentUser={engineerUser} onNavigate={onNavigate} />);
    await screen.findByRole('option', { name: /Rafale F3R/i });

    fireEvent.change(screen.getByPlaceholderText(/HAF-410/i), {
      target: { value: 'HAF-410' },
    });
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: '1' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Ένταξη Αεροσκάφους/i }));

    const errorBanner = await screen.findByTestId('fleet-error-banner');
    expect(errorBanner).toHaveTextContent(/Υπάρχει ήδη αεροσκάφος με αυτό το Serial Number/i);
  });

  it('εμφανίζει σφάλμα validation για αρνητικές ώρες πτήσης', async () => {
    render(<FleetInductionPage currentUser={engineerUser} onNavigate={onNavigate} />);
    await screen.findByRole('option', { name: /Rafale F3R/i });

    fireEvent.change(screen.getByPlaceholderText(/HAF-410/i), {
      target: { value: 'HAF-411' },
    });
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: '1' },
    });
    fireEvent.change(screen.getByLabelText(/ώρες πτήσης/i), {
      target: { value: '-5' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Ένταξη Αεροσκάφους/i }));

    expect(fleetApi.inductAircraft).not.toHaveBeenCalled();
    expect(screen.getByText(/αρνητικές|>= 0|μη αρνητικός/i)).toBeInTheDocument();
  });

  it('εμφανίζει error banner όταν αποτύχει η φόρτωση μοντέλων (500)', async () => {
    vi.mocked(aircraftModelsApi.fetchAircraftModels).mockRejectedValueOnce(
      new Error('Network error')
    );

    render(<FleetInductionPage currentUser={engineerUser} onNavigate={onNavigate} />);

    const errorBanner = await screen.findByRole('alert');
    expect(errorBanner).toBeInTheDocument();
  });

  it('καλεί το onNavigate("/") όταν πατηθεί το κουμπί «Επιστροφή» ή «Ακύρωση»', async () => {
    render(<FleetInductionPage currentUser={engineerUser} onNavigate={onNavigate} />);
    await screen.findByRole('option', { name: /Rafale F3R/i });

    fireEvent.click(screen.getByRole('button', { name: /Επιστροφή/i }));
    expect(onNavigate).toHaveBeenCalledWith('/');

    fireEvent.click(screen.getByRole('button', { name: /Ακύρωση/i }));
    expect(onNavigate).toHaveBeenCalledTimes(2);
  });

  it('εμφανίζει error banner σε γενικό σφάλμα API κατά την υποβολή (500)', async () => {
    vi.mocked(fleetApi.inductAircraft).mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 500,
        data: {
          message: 'Εσωτερικό σφάλμα διακομιστή.',
        },
      },
    });

    render(<FleetInductionPage currentUser={engineerUser} onNavigate={onNavigate} />);
    await screen.findByRole('option', { name: /Rafale F3R/i });

    fireEvent.change(screen.getByPlaceholderText(/HAF-410/i), {
      target: { value: 'HAF-412' },
    });
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: '1' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Ένταξη Αεροσκάφους/i }));

    const errorBanner = await screen.findByRole('alert');
    expect(errorBanner).toHaveTextContent(/Εσωτερικό σφάλμα διακομιστή|σφάλμα/i);
  });
});