import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AquaTrackProvider, useAquaTrack } from './context/AquaTrackContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { AquariumsPage } from './pages/AquariumsPage';
import { AquariumDetailPage } from './pages/AquariumDetailPage';
import { WaterQualityPage } from './pages/WaterQualityPage';
import { AICopilotPage } from './pages/AICopilotPage';
import { LivestockPage } from './pages/LivestockPage';
import { CompatibilityPage } from './pages/CompatibilityPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { CalculatorsPage } from './pages/CalculatorsPage';
import { EquipmentPage } from './pages/EquipmentPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { JournalPage } from './pages/JournalPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ProfilePage } from './pages/ProfilePage';
import { DigitalTwinPage } from './pages/DigitalTwinPage';
import { EarlyWarningPage } from './pages/EarlyWarningPage';
import { WhatIfLabPage } from './pages/WhatIfLabPage';
import { PassportManagePage } from './pages/PassportManagePage';
import { PublicPassportPage } from './pages/PublicPassportPage';

function ProtectedAppRoute({ children }: { children: React.ReactNode }) {
  const { mode } = useAquaTrack();
  if (mode === 'unauthenticated') {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <AquaTrackProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/passport/:token" element={<PublicPassportPage />} />

          <Route
            path="/app"
            element={
              <ProtectedAppRoute>
                <AppShell />
              </ProtectedAppRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="digital-twin" element={<DigitalTwinPage />} />
            <Route path="early-warning" element={<EarlyWarningPage />} />
            <Route path="what-if-lab" element={<WhatIfLabPage />} />
            <Route path="passport" element={<PassportManagePage />} />
            <Route path="aquariums" element={<AquariumsPage />} />
            <Route path="aquariums/:id" element={<AquariumDetailPage />} />
            <Route path="water-quality" element={<WaterQualityPage />} />
            <Route path="copilot" element={<AICopilotPage />} />
            <Route path="livestock" element={<LivestockPage />} />
            <Route path="compatibility" element={<CompatibilityPage />} />
            <Route path="maintenance" element={<MaintenancePage />} />
            <Route path="calculators" element={<CalculatorsPage />} />
            <Route path="equipment" element={<EquipmentPage />} />
            <Route path="expenses" element={<ExpensesPage />} />
            <Route path="journal" element={<JournalPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AquaTrackProvider>
  );
}
