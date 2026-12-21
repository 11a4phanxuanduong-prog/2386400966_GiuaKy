import { useState } from "react";
import Dashboard from "./Dashboard";
import Exams from "./Exams";
import ImportPage from "./ImportPage";
import Preview from "./Preview";
import Stats from "./Stats";

export type Page = { name: "dashboard" | "exams" | "import" | "stats" } | { name: "preview"; id: number };

const NAV: [Page["name"], string][] = [
  ["dashboard", "Tổng quan"], ["exams", "Quản lý đề thi"], ["import", "Import đề thi Word"], ["stats", "Thống kê kết quả"],
];
const TITLE: Record<Page["name"], string> = {
  dashboard: "Tổng quan", exams: "Quản lý đề thi", import: "Import đề thi Word",
  stats: "Thống kê kết quả", preview: "Xem trước & Chỉnh sửa đề thi",
};

export default function App() {
  const [page, setPage] = useState<Page>({ name: "dashboard" });
  const go = (p: Page) => setPage(p);
  const active = page.name === "preview" ? "exams" : page.name;
  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><div className="logo">🎓</div><div><b>TOEIC Master</b><small>Giảng viên &amp; Quản trị</small></div></div>
        <nav className="nav">
          {NAV.map(([n, label]) => (
            <button key={n} className={active === n ? "on" : ""} onClick={() => go({ name: n } as Page)}>{label}</button>
          ))}
        </nav>
      </aside>
      <div>
        <header className="top"><h1>{TITLE[page.name]}</h1><div className="who"><b>Giảng viên TOEIC</b><br /><small>MSSV 2386400966</small></div></header>
        <main className="main">
          {page.name === "dashboard" && <Dashboard go={go} />}
          {page.name === "exams" && <Exams go={go} />}
          {page.name === "import" && <ImportPage go={go} />}
          {page.name === "stats" && <Stats />}
          {page.name === "preview" && <Preview id={page.id} go={go} />}
        </main>
      </div>
    </div>
  );
}
