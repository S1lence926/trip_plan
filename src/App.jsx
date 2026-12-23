/* src/App.jsx — маршруты: / , /trip , /trips , 404. */

import { Routes, Route } from 'react-router-dom';
import Home from './components/Home.jsx';
import TripPage from './components/TripPage.jsx';
import TripList from './components/TripList.jsx';
import NotFound from './components/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/trip" element={<TripPage />} />
      <Route path="/trips" element={<TripList />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
