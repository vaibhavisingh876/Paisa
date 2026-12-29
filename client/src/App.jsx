import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import BudgetsPage from './pages/BudgetsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import OverviewPage from './pages/OverviewPage.jsx';
import TransactionsPage from './pages/TransactionsPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<OverviewPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="budgets" element={<BudgetsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}
