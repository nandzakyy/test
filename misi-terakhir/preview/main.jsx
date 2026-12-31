import { createRoot } from "react-dom/client";
import { App } from "@/components/App";
import { MISSIONS } from "@/data/missions";
import { CATEGORIES } from "@/data/awards";
import Invitation from "@/app/page";
import Headquarters from "@/app/hq/page";
import Missions from "@/app/missions/page";
import { Mission } from "@/app/missions/[id]/Mission";
import Archive from "@/app/archive/page";
import Awards from "@/app/awards/page";
import { Award } from "@/app/awards/[id]/Award";
import Hall from "@/app/hall/page";
import Surabaya from "@/app/surabaya/page";
import Finale from "@/app/finale/page";
import Envelope from "@/app/envelope/page";
import Director from "@/app/ruang-sutradara/page";
import Link, { usePath } from "./shims/router.jsx";

const PAGES = { hq: Headquarters, missions: Missions, archive: Archive, awards: Awards, hall: Hall, surabaya: Surabaya, finale: Finale, envelope: Envelope, "ruang-sutradara": Director };

function Page() {
  const [, name, id] = usePath().split("/");
  if (name === "missions" && id in MISSIONS) return <Mission key={id} id={id} />;
  if (name === "awards" && CATEGORIES.some((c) => c.id === id)) return <Award key={id} id={id} />;
  const P = PAGES[name] ?? Invitation;
  return <P />;
}

const tap = { display: "inline-flex", alignItems: "center", minHeight: 44, color: "inherit", fontWeight: 700 };
function Bar() {
  return (
    <nav aria-label="Pratinjau" style={{ background: "#17233b", color: "#fff", padding: "0 1.25rem", fontSize: 15 }}>
      <div style={{ display: "flex", flexWrap: "wrap", columnGap: 20 }}>
        <Link href="/" style={tap}>Undangan</Link>
        <Link href="/hq" style={tap}>Kabinet</Link>
        <Link href="/ruang-sutradara" style={tap}>Ruang sutradara</Link>
      </div>
      <details style={{ paddingBottom: 10 }}>
        <summary>Ini pratinjau untuk Ananda</summary>
        <p style={{ marginTop: 6 }}>Belum bisa di sini: gambar peta, cari tempat, tautan pendek Google Maps, rekam suara, dan link undangan. Pin lewat koordinat tetap bisa. Semua itu ada di versi yang di-deploy.</p>
      </details>
    </nav>
  );
}

createRoot(document.getElementById("root")).render(<><Bar /><App><Page /></App></>);
