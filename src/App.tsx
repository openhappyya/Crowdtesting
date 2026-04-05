import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './components/HomePage';
import TextbookUpload from './components/TextbookUpload';
import ExamConfigCreator from './components/ExamConfigCreator';
import { ExamList, ExamPage, ExamResults } from './components/ExamComponents';
import HistoryPage from './components/HistoryPage';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/textbooks" element={<TextbookUpload />} />
          <Route path="/exam-configs" element={<ExamConfigCreator />} />
          <Route path="/exams" element={<ExamList />} />
          <Route path="/exam" element={<ExamPage />} />
          <Route path="/exam/results" element={<ExamResults />} />
          <Route path="/history" element={<HistoryPage />} />
        </Routes>
      </main>
    </div>
  );
};

export default App;
