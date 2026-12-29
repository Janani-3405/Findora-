import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CATEGORIES, CATEGORY_ICONS } from "../utils/itemHelpers";
import "./SearchSection.css";

function SearchSection() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = search.trim();
    navigate(
      trimmed ? `/browse?search=${encodeURIComponent(trimmed)}` : "/browse"
    );
  };

  return (
    <section className="search-section">
      <h2>Find What You're Looking For</h2>
      <p>Search for lost or found items in your area.</p>

      <form className="search-box" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search by item name, description, or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <button type="submit">Search</button>
      </form>

      <h3>Browse by Category</h3>

      <div className="categories">
        {CATEGORIES.map((category) => (
          <button
            type="button"
            className="category-card"
            key={category}
            onClick={() =>
              navigate(`/browse?category=${encodeURIComponent(category)}`)
            }
          >
            <span className="category-icon">{CATEGORY_ICONS[category]}</span>
            <h4>{category}</h4>
          </button>
        ))}
      </div>
    </section>
  );
}

export default SearchSection;
