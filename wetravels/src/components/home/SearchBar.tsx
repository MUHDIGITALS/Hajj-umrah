import { useState, type FormEvent } from "react";
import { useNavigate } from "../../router";
import { CalendarIcon, Icon, KaabaIcon, PeopleIcon } from "../Icons";
import { MAX_PILGRIMS } from "../../services/validation";

interface Errors {
  pilgrims?: string;
}

export default function SearchBar() {
  const navigate = useNavigate();
  const [season, setSeason] = useState("");
  const [pilgrims, setPilgrims] = useState(1);
  const [errors, setErrors] = useState<Errors>({});

  const step = (delta: number) => setPilgrims((n) => Math.min(MAX_PILGRIMS, Math.max(1, n + delta)));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!Number.isInteger(pilgrims) || pilgrims < 1 || pilgrims > MAX_PILGRIMS) {
      next.pilgrims = `Enter 1 to ${MAX_PILGRIMS} pilgrims.`;
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    navigate(`/packages?${season ? `season=${season}&` : ""}pilgrims=${pilgrims}#results`);
  };

  return (
    <form className="search-card" onSubmit={onSubmit} noValidate aria-label="Search packages">
      <div className="sfield">
        <KaabaIcon />
        <div className="sfield-body">
          <label htmlFor="s-type">Journey type</label>
          <select id="s-type" defaultValue="umrah" disabled aria-describedby="s-type-note">
            <option value="umrah">Umrah</option>
          </select>
          <span className="sfield-error" id="s-type-note" style={{ color: "inherit", opacity: 0.7 }}>Hajj: register interest</span>
        </div>
      </div>

      <div className="sfield">
        <CalendarIcon />
        <div className="sfield-body">
          <label htmlFor="s-season">Travel period</label>
          <select id="s-season" value={season} onChange={(e) => setSeason(e.target.value)}>
            <option value="">Any period</option>
            <option value="december">December</option>
            <option value="january">January</option>
            <option value="ramadan">Ramadan</option>
          </select>
        </div>
      </div>

      <div className={`sfield${errors.pilgrims ? " has-error" : ""}`}>
        <PeopleIcon />
        <div className="sfield-body">
          <span className="sfield-label" id="s-pil-label">Pilgrims</span>
          <div className="stepper" role="group" aria-labelledby="s-pil-label">
            <button type="button" onClick={() => step(-1)} aria-label="Fewer pilgrims" disabled={pilgrims <= 1}>
              <Icon name="minus" size={18} strokeWidth={2.4} />
            </button>
            <output aria-live="polite">{pilgrims} {pilgrims === 1 ? "person" : "people"}</output>
            <button type="button" onClick={() => step(1)} aria-label="More pilgrims" disabled={pilgrims >= MAX_PILGRIMS}>
              <Icon name="plus" size={18} strokeWidth={2.4} />
            </button>
          </div>
          {errors.pilgrims && <span className="sfield-error" role="alert">{errors.pilgrims}</span>}
        </div>
      </div>

      <button type="submit" className="btn btn--primary search-submit">
        <Icon name="search" size={22} strokeWidth={2.2} />
        <span>Search Packages</span>
      </button>
    </form>
  );
}
