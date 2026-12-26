import { useId, useState } from 'react'

// Bootstrap-styled accordion driven by React state (no Bootstrap JS needed).
// items: [{ id, title, body }]. One panel is open at a time; clicking the open
// one closes it.
export default function Accordion({ items, defaultOpen = null }) {
  const [openId, setOpenId] = useState(defaultOpen)
  const baseId = useId()

  return (
    <div className="accordion">
      {items.map((item, i) => {
        const open = openId === item.id
        const headerId = `${baseId}-header-${i}`
        const panelId = `${baseId}-panel-${i}`
        return (
          <div className="accordion-item" key={item.id}>
            <h3 className="accordion-header" id={headerId}>
              <button
                type="button"
                className={`accordion-button${open ? '' : ' collapsed'}`}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenId(open ? null : item.id)}
              >
                {item.title}
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={headerId}
              className={`accordion-collapse collapse${open ? ' show' : ''}`}
            >
              <div className="accordion-body">{item.body}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
