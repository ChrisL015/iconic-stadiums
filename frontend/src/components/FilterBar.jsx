const SORT_OPTIONS = [
  { value: 'name', label: 'Name (A to Z)' },
  { value: 'capacityDesc', label: 'Capacity (high to low)' },
  { value: 'capacityAsc', label: 'Capacity (low to high)' },
  { value: 'yearDesc', label: 'Year built (newest)' },
  { value: 'yearAsc', label: 'Year built (oldest)' },
]

export default function FilterBar({ search, sort, onChange }) {
  function handleSubmit(event) {
    event.preventDefault()
    onChange({ search: new FormData(event.currentTarget).get('search').trim() })
  }

  return (
    <div className="row g-3 mb-4">
      <form className="col-md-8" role="search" onSubmit={handleSubmit}>
        <div className="input-group">
          {/* key resets the box when the URL's search changes */}
          <input
            key={search}
            type="search"
            name="search"
            className="form-control"
            defaultValue={search}
            maxLength={100}
            placeholder="Search by name, team, or city"
            aria-label="Search by name, team, or city"
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </div>
      </form>
      <div className="col-md-4">
        <select
          className="form-select"
          aria-label="Sort stadiums"
          value={sort}
          onChange={(e) => onChange({ sort: e.target.value === 'name' ? '' : e.target.value })}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
