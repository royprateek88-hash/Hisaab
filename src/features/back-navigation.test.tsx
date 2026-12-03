import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppFeedbackContext, type AppFeedbackContextValue } from '../app/appFeedbackContext';
import { AppSettingsContext, type AppSettingsContextValue } from '../app/appSettingsContext';
import '../lib/i18n';
import { BackupExportPage } from './backup/BackupExportPage';
import { StatementImportPage } from './backup/StatementImportPage';
import { CashPage } from './cash/CashPage';
import { UpiGuidePage } from './guide/UpiGuidePage';
import { UdhaarPage } from './udhaar/UdhaarPage';

const settingsValue: AppSettingsContextValue = {
  language: 'en',
  textSize: '100',
  theme: 'light',
  ready: true,
  updateLanguage: vi.fn().mockResolvedValue(undefined),
  updateTextSize: vi.fn().mockResolvedValue(undefined),
  updateTheme: vi.fn().mockResolvedValue(undefined),
};

const feedbackValue: AppFeedbackContextValue = {
  showSnackbar: vi.fn(),
  openAddExpense: vi.fn(),
  openEditExpense: vi.fn(),
  openBankMessage: vi.fn(),
  openUpiConfirm: vi.fn(),
};

function renderPage(initialEntries: string[], initialIndex = 0) {
  return render(
    <AppSettingsContext.Provider value={settingsValue}>
      <AppFeedbackContext.Provider value={feedbackValue}>
        <MemoryRouter initialEntries={initialEntries} initialIndex={initialIndex}>
          <Routes>
            <Route path="/" element={<div data-testid="route-home">Home</div>} />
            <Route path="/more" element={<div data-testid="route-more">More</div>} />
            <Route path="/diary" element={<div data-testid="route-diary">Diary</div>} />
            <Route path="/cash" element={<CashPage />} />
            <Route path="/udhaar" element={<UdhaarPage />} />
            <Route path="/guide/upi" element={<UpiGuidePage />} />
            <Route path="/backup" element={<BackupExportPage />} />
            <Route path="/import" element={<StatementImportPage />} />
          </Routes>
        </MemoryRouter>
      </AppFeedbackContext.Provider>
    </AppSettingsContext.Provider>,
  );
}

describe('page back button fallbacks', () => {
  const originalState = window.history.state;

  afterEach(() => {
    cleanup();
    window.history.replaceState(originalState, '');
  });

  it.each([
    { path: '/cash', fallbackTestId: 'route-home' },
    { path: '/udhaar', fallbackTestId: 'route-home' },
    { path: '/guide/upi', fallbackTestId: 'route-more' },
    { path: '/backup', fallbackTestId: 'route-more' },
    { path: '/import', fallbackTestId: 'route-more' },
  ])(
    'falls back to $fallbackTestId from $path when there is no in-app history',
    ({ path, fallbackTestId }) => {
      window.history.replaceState({ idx: 0 }, '');
      renderPage([path]);

      const header = screen.getByRole('banner');
      fireEvent.click(within(header).getByRole('button', { name: /^back$/i }));

      expect(screen.getByTestId(fallbackTestId)).toBeInTheDocument();
    },
  );

  it('navigates back to the previous in-app route when in-app history exists', () => {
    window.history.replaceState({ idx: 1 }, '');
    renderPage(['/diary', '/cash'], 1);

    const header = screen.getByRole('banner');
    fireEvent.click(within(header).getByRole('button', { name: /^back$/i }));

    expect(screen.getByTestId('route-diary')).toBeInTheDocument();
  });
});
