import { useEffect, useState } from "react";
import { itemsAPI } from "../services/api";
import "./CommunityStats.css";

function CommunityStats() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;

    const fetchStats = async () => {
      try {
        const data = await itemsAPI.getStats();
        if (active) setStats(data);
      } catch {
        // Hide strip gracefully if backend is unavailable
      }
    };

    fetchStats();
    return () => {
      active = false;
    };
  }, []);

  if (!stats) return null;

  return (
    <section className="community-stats" aria-label="Community statistics">
      <div className="community-stats-grid">
        <div className="community-stat-item">
          <h3>{stats.totalItems}</h3>
          <p>Total Reports</p>
        </div>
        <div className="community-stat-item">
          <h3>{stats.lostItems}</h3>
          <p>Active Lost</p>
        </div>
        <div className="community-stat-item">
          <h3>{stats.foundItems}</h3>
          <p>Active Found</p>
        </div>
        <div className="community-stat-item">
          <h3>{stats.resolvedItems}</h3>
          <p>Items Reunited</p>
        </div>
      </div>
    </section>
  );
}

export default CommunityStats;
