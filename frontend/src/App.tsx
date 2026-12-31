import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { DynamicPage } from './pages/core';
import { ServiceDetail } from './pages/services';
import { ProjectDetail } from './pages/projects';
import { IndustryDetail } from './pages/industries';
import { JobDetail } from './pages/careers';
import { BlogPost } from './pages/blog';
import { NoticeDetail, TenderDetail } from './pages/notices';
import { NotFound } from './pages/core';

// The admin area is a separate chunk so visitors never download it.
const AdminApp = lazy(() => import('./admin/AdminApp'));

export default function App() {
  return (
    <Routes>
      <Route path="admin/*" element={<Suspense fallback={<p className="p-10">Loading…</p>}><AdminApp /></Suspense>} />
      <Route element={<Layout />}>
        <Route index element={<DynamicPage slug="home" />} />
        <Route path="services" element={<DynamicPage slug="services" />} />
        <Route path="services/:slug" element={<ServiceDetail />} />
        <Route path="projects" element={<DynamicPage slug="projects" />} />
        <Route path="projects/:slug" element={<ProjectDetail />} />
        <Route path="industries" element={<DynamicPage slug="industries" />} />
        <Route path="industries/:slug" element={<IndustryDetail />} />
        <Route path="careers" element={<DynamicPage slug="careers" />} />
        <Route path="careers/:slug" element={<JobDetail />} />
        <Route path="contact" element={<DynamicPage slug="contact" />} />
        <Route path="faqs" element={<DynamicPage slug="faqs" />} />
        <Route path="news" element={<DynamicPage slug="news" />} />
        <Route path="news/:slug" element={<BlogPost type="news" />} />
        <Route path="insights" element={<DynamicPage slug="insights" />} />
        <Route path="notices" element={<DynamicPage slug="notices" />} />
        <Route path="notices/:slug" element={<NoticeDetail />} />
        <Route path="tenders" element={<DynamicPage slug="tenders" />} />
        <Route path="tenders/:slug" element={<TenderDetail />} />
        <Route path="insights/:slug" element={<BlogPost type="insight" />} />
        {/* about, privacy-policy, terms-and-conditions and any CMS-created page */}
        <Route path=":slug" element={<DynamicPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
