import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { motion, AnimatePresence } from 'motion/react';

// Lazy load pages
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Interview = React.lazy(() => import('./pages/Interview'));
const Resume = React.lazy(() => import('./pages/Resume'));
const Research = React.lazy(() => import('./pages/Research'));
const CVMaker = React.lazy(() => import('./components/CVMaker'));
const JobSearch = React.lazy(() => import('./pages/JobSearch'));

const PageWrapper = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.3 }}
    className="w-full h-full"
  >
    {children}
  </motion.div>
);

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-cyber-navy text-gray-200 font-sans">
        <Navbar />
        <Sidebar />

        <main className="pl-64 pt-16 h-screen overflow-hidden">
          <div className="h-full p-8 overflow-y-auto custom-scrollbar">
            <React.Suspense fallback={
              <div className="h-full flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-cyber-blue/20 border-t-cyber-blue rounded-full animate-spin"></div>
              </div>
            }>
              <AnimatePresence mode="wait">
                <Routes>
                  <Route path="/" element={<PageWrapper><Dashboard /></PageWrapper>} />
                  <Route path="/interview" element={<PageWrapper><Interview /></PageWrapper>} />
                  <Route path="/resume" element={<PageWrapper><Resume /></PageWrapper>} />
                  <Route path="/research" element={<PageWrapper><Research /></PageWrapper>} />
                  <Route path="/cv-maker" element={<PageWrapper><CVMaker /></PageWrapper>} />
                  <Route path="/job-search" element={<PageWrapper><JobSearch /></PageWrapper>} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AnimatePresence>
            </React.Suspense>
          </div>
        </main>
      </div>
    </BrowserRouter>
  );
}
