import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Web3Provider } from './contexts/Web3Context';
import Layout from './components/Layout';
import Home from './pages/Home';
import Submit from './pages/Submit';
import Queue from './pages/Queue';
import Results from './pages/Results';
import Trending from './pages/Trending';
import Account from './pages/Account';
import ContentDetail from './pages/ContentDetail';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      refetchInterval: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Web3Provider>
        <Router>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="submit" element={<Submit />} />
              <Route path="queue" element={<Queue />} />
              <Route path="results" element={<Results />} />
              <Route path="trending" element={<Trending />} />
              <Route path="account" element={<Account />} />
              <Route path="content/:id" element={<ContentDetail />} />
            </Route>
          </Routes>
        </Router>
      </Web3Provider>
    </QueryClientProvider>
  );
}

export default App;
