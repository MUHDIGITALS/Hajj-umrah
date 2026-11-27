import { useState, type FormEvent } from "react";
import { useNavigate } from "../../router";
import { CalendarIcon, Icon, KaabaIcon, PeopleIcon } from "../Icons";
import { MAX_PILGRIMS, isFutureOrToday, todayISO } from "../../services/validation";
import type { JourneyType } from "../../types";

interface Errors {
  type?: string;
  date?: string;
  pilgrims?: string;
}

export default function SearchBar() {
  const navigate = useNavigate();
  const [type, setType] = useState<JourneyType | "">("");
  const [date, setDate] = useState("");
  const [pilgrims, setPilgrims] = useState(1);
  const [errors, setErrors] = useState<Errors>({});

  const step = (delta: number) => setPilgrims((n) => Math.min(MAX_PILGRIMS, Math.max(1, n + delta)));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!type) next.type = "Choose Hajj or Umrah.";
    if (!date) next.date = "Choose a travel date.";
    else if (!isFutureOrToday(date)) next.date = "Choose today or a later date.";
    if (!Number.isInteger(pilgrims) || pilgrims < 1 || pilgrims > MAX_PILGRIMS) {
      next.pilgrims = `Enter 1 to ${MAX_PILGRIMS} pilgrims.`;
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    navigate(`/${type}-packages?date=${date}&pilgrims=${pilgrims}#results`);
  };

  return (
    <form className="search-card" onSubmit={onSubmit} noValidate aria-label="Search packages">
      <div className={`sfield${errors.type ? " has-error" : ""}`}>
        <KaabaIcon />
        <div className="sfield-body">
          <label htmlFor="s-type">Journey type</label>
          <select
            id="s-type"
            value={type}
            onChange={(e) => setType(e.target.value as JourneyType | "")}
            aria-invalid={!!errors.type}
            aria-describedby={errors.type ? "s-type-err" : undefined}
          >
            <option value="">Hajj or Umrah</option>
            <option value="hajj">Hajj</option>
            <option value="umrah">Umrah</option>
          </select>
          {errors.type && <span className="sfield-error" id="s-type-err" role="alert">{errors.type}</span>}
        </div>
      </div>

      <div className={`sfield${errors.date ? " has-error" : ""}`}>
        <CalendarIcon />
        <div className="sfield-body">
          <label htmlFor="s-date">Travel date</label>
          <input
            id="s-date"
            type="date"
            min={todayISO()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={!!errors.date}
            aria-describedby={errors.date ? "s-date-err" : undefined}
          />
          {errors.date && <span className="sfield-error" id="s-date-err" role="alert">{errors.date}</span>}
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
