import { Routes, Route } from 'react-router'
import Layout from '@/components/Layout'
import Home from '@/pages/Home'
import Portfolio from '@/pages/Portfolio'
import Markets from '@/pages/Markets'
import Research from '@/pages/Research'
import Watchlist from '@/pages/Watchlist'
import Goals from '@/pages/Goals'
import DailyBrief from '@/pages/DailyBrief'
import Timeline from '@/pages/Timeline'
import Memory from '@/pages/Memory'
import Twin from '@/pages/Twin'
import Accuracy from '@/pages/Accuracy'
import Shadow from '@/pages/Shadow'
import Graph from '@/pages/Graph'
import Household from '@/pages/Household'
import Life from '@/pages/Life'
import Agents from '@/pages/Agents'
import Money from '@/pages/Money'
import News from '@/pages/News'
import Risk from '@/pages/Risk'
import Settings from '@/pages/Settings'
import Login from '@/pages/Login'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="portfolio" element={<Portfolio />} />
        <Route path="markets" element={<Markets />} />
        <Route path="research" element={<Research />} />
        <Route path="watchlist" element={<Watchlist />} />
        <Route path="goals" element={<Goals />} />
        <Route path="brief" element={<DailyBrief />} />
        <Route path="timeline" element={<Timeline />} />
        <Route path="memory" element={<Memory />} />
        <Route path="twin" element={<Twin />} />
        <Route path="accuracy" element={<Accuracy />} />
        <Route path="shadow" element={<Shadow />} />
        <Route path="graph" element={<Graph />} />
        <Route path="household" element={<Household />} />
        <Route path="life" element={<Life />} />
        <Route path="agents" element={<Agents />} />
        <Route path="money" element={<Money />} />
        <Route path="news" element={<News />} />
        <Route path="risk" element={<Risk />} />
        <Route path="settings" element={<Settings />} />
        <Route path="login" element={<Login />} />
      </Route>
    </Routes>
  )
}
