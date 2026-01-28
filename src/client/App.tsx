import { Routes, Route } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { Dashboard } from './pages/Dashboard';
import { Projects } from './pages/Projects';
import { ProjectDetail } from './pages/ProjectDetail';
import { Updates } from './pages/Updates';
import { Rollups } from './pages/Rollups';
import { RollupDetail } from './pages/RollupDetail';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:id" element={<ProjectDetail />} />
        <Route path="/updates" element={<Updates />} />
        <Route path="/rollups" element={<Rollups />} />
        <Route path="/rollups/:id" element={<RollupDetail />} />
      </Route>
    </Routes>
  );
}
