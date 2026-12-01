import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Layout from './layouts/Layout';

import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Applications from './pages/Applications';
import ComponentsDemo from './pages/ComponentsDemo';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Login page without common layout */}
        <Route path="/login" element={<Login />} />

        {/* Common layout for application pages */}
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/applications" element={<Applications />} />
          <Route path="/components-demo" element={<ComponentsDemo />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
