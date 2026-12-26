import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import PublicLayout from "@/components/PublicLayout";
import MemberLayout from "@/components/MemberLayout";
import Home from "@/pages/Home";
import { About, Blueprint, CalendarPage, DisclaimerPage, Pricing, RiskCalc, Verify } from "@/pages/Public";
import { Invite, Login, Register, ResetPassword } from "@/pages/Auth";
import Dashboard from "@/pages/member/Dashboard";
import { Course, Lesson } from "@/pages/member/Course";
import { AIMentor, Journal, Leaderboard, LotCalc, MemberCalendar } from "@/pages/member/Tools";
import { Profile, Upgrade } from "@/pages/member/Account";
import CardPage from "@/pages/member/CardPage";
import Admin from "@/pages/Admin";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/tentang" element={<About />} />
          <Route path="/blueprint" element={<Blueprint />} />
          <Route path="/kalender" element={<CalendarPage />} />
          <Route path="/kalkulator" element={<RiskCalc />} />
          <Route path="/harga" element={<Pricing />} />
          <Route path="/verifikasi" element={<Verify />} />
          <Route path="/verifikasi/:id" element={<Verify />} />
          <Route path="/disclaimer" element={<DisclaimerPage />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/daftar" element={<Register />} />
        <Route path="/undangan/:token" element={<Invite />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route element={<MemberLayout />}>
          <Route path="/member" element={<Dashboard />} />
          <Route path="/member/modul" element={<Course />} />
          <Route path="/member/modul/:id" element={<Lesson />} />
          <Route path="/member/jurnal" element={<Journal />} />
          <Route path="/member/kalkulator-lot" element={<LotCalc />} />
          <Route path="/member/leaderboard" element={<Leaderboard />} />
          <Route path="/member/ai-mentor" element={<AIMentor />} />
          <Route path="/member/kalender" element={<MemberCalendar />} />
          <Route path="/member/kartu" element={<CardPage />} />
          <Route path="/member/upgrade" element={<Upgrade />} />
          <Route path="/member/profil" element={<Profile />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/:tab" element={<Admin />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster richColors />
    </>
  );
}
