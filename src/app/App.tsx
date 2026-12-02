import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useOnboardingDone } from '../db/hooks';
import { HomePage } from '../features/home/HomePage';
import { OnboardingFlow } from '../features/onboarding/OnboardingFlow';
import { useAppSettings } from './appSettingsContext';
import { Layout } from './Layout';
import { Providers } from './Providers';

const DiaryPage = lazy(() =>
  import('../features/diary/DiaryPage').then((m) => ({ default: m.DiaryPage })),
);
const InsightsPage = lazy(() =>
  import('../features/insights/InsightsPage').then((m) => ({ default: m.InsightsPage })),
);
const MorePage = lazy(() =>
  import('../features/more/MorePage').then((m) => ({ default: m.MorePage })),
);
const CategoriesPage = lazy(() =>
  import('../features/categories/CategoriesPage').then((m) => ({ default: m.CategoriesPage })),
);
const CashPage = lazy(() =>
  import('../features/cash/CashPage').then((m) => ({ default: m.CashPage })),
);
const RecurringPage = lazy(() =>
  import('../features/recurring/RecurringPage').then((m) => ({ default: m.RecurringPage })),
);
const BudgetsPage = lazy(() =>
  import('../features/budgets/BudgetsPage').then((m) => ({ default: m.BudgetsPage })),
);
const UdhaarPage = lazy(() =>
  import('../features/udhaar/UdhaarPage').then((m) => ({ default: m.UdhaarPage })),
);
const UpiGuidePage = lazy(() =>
  import('../features/guide/UpiGuidePage').then((m) => ({ default: m.UpiGuidePage })),
);
const BackupExportPage = lazy(() =>
  import('../features/backup/BackupExportPage').then((m) => ({ default: m.BackupExportPage })),
);
const StatementImportPage = lazy(() =>
  import('../features/backup/StatementImportPage').then((m) => ({
    default: m.StatementImportPage,
  })),
);
const ComponentsPage = lazy(() =>
  import('../features/dev/ComponentsPage').then((m) => ({ default: m.ComponentsPage })),
);

function AppRoutes() {
  const { ready } = useAppSettings();
  const onboardingDone = useOnboardingDone();

  if (!ready || onboardingDone === undefined) {
    return null;
  }

  if (!onboardingDone) {
    return <OnboardingFlow />;
  }

  return (
    <Layout>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/diary" element={<DiaryPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/more" element={<MorePage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/cash" element={<CashPage />} />
          <Route path="/recurring" element={<RecurringPage />} />
          <Route path="/budgets" element={<BudgetsPage />} />
          <Route path="/udhaar" element={<UdhaarPage />} />
          <Route path="/guide/upi" element={<UpiGuidePage />} />
          <Route path="/backup" element={<BackupExportPage />} />
          <Route path="/import" element={<StatementImportPage />} />
          {import.meta.env.DEV && <Route path="/dev/components" element={<ComponentsPage />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export function App() {
  return (
    <Providers>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </Providers>
  );
}
