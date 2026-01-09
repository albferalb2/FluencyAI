type TabKey = "hablar" | "vocabulario" | "progreso";

type Props = {
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
};

export default function DashboardTabs({ activeTab, setActiveTab }: Props) {
  return (
    <ul className="nav nav-pills nav-fill">
      <li className="nav-item">
        <button
          className={`nav-link ${activeTab === "hablar" ? "active" : ""}`}
          onClick={() => setActiveTab("hablar")}
        >
          Hablar con IA
        </button>
      </li>

      <li className="nav-item">
        <button
          className={`nav-link ${activeTab === "vocabulario" ? "active" : ""}`}
          onClick={() => setActiveTab("vocabulario")}
        >
          Vocabulario
        </button>
      </li>

      <li className="nav-item">
        <button
          className={`nav-link ${activeTab === "progreso" ? "active" : ""}`}
          onClick={() => setActiveTab("progreso")}
        >
          Progreso
        </button>
      </li>
    </ul>
  );
}
