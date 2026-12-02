import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { HostPage } from "./engine/pages/HostPage";
import { LobbyPage } from "./engine/pages/LobbyPage";
import { PlayPage } from "./engine/pages/PlayPage";
import { tierPack } from "./tier-pack/tier.config";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LobbyPage tier={tierPack} />} />
        <Route path="/play" element={<PlayPage tier={tierPack} />} />
        <Route path="/host" element={<HostPage tier={tierPack} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
