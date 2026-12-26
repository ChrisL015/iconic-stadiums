import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { apiFetch } from '../api'
import Accordion from '../components/Accordion'
import { imageUrl } from '../images'
import './AboutFAQ.css'

function Loading({ label }) {
  return (
    <div className="text-center py-4">
      <div className="spinner-border" role="status">
        <span className="visually-hidden">{label}</span>
      </div>
    </div>
  )
}

function LoadError({ message, onRetry }) {
  return (
    <div className="alert alert-danger d-flex justify-content-between align-items-center gap-3">
      <span>{message}</span>
      <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>
        Try again
      </button>
    </div>
  )
}

function Avatar({ name, photo }) {
  const [broken, setBroken] = useState(false)
  if (photo && !broken) {
    return <img src={imageUrl(photo)} alt={name} className="team-card__photo" onError={() => setBroken(true)} />
  }
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
  return (
    <div className="team-card__photo team-card__photo--initials" aria-hidden="true">
      {initials}
    </div>
  )
}

// "https://en.wikipedia.org/wiki/..." -> "en.wikipedia.org"
function siteName(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function TeamCard({ author }) {
  return (
    <div className="col-md-6">
      <article className="team-card h-100">
        <Avatar name={author.name} photo={author.photo} />
        <h3 className="team-card__name">{author.name}</h3>
        {(author.major || author.year) && (
          <p className="team-card__meta">{[author.major, author.year].filter(Boolean).join(', ')}</p>
        )}
        {author.contribution && <p className="team-card__contribution">{author.contribution}</p>}
        {author.bio && <p className="team-card__bio">{author.bio}</p>}
        {author.pages?.length > 0 && (
          <>
            <h4 className="team-card__label">Pages built</h4>
            <ul className="chip-list">
              {author.pages.map((page) => (
                <li key={page} className="chip">{page}</li>
              ))}
            </ul>
          </>
        )}
        {author.email && (
          <a className="team-card__email" href={`mailto:${author.email}`}>
            {author.email}
          </a>
        )}
      </article>
    </div>
  )
}

export default function AboutFAQ() {
  const { hash } = useLocation()
  const [authors, setAuthors] = useState(null)
  const [aboutError, setAboutError] = useState(null)
  const [aboutTry, setAboutTry] = useState(0) // bumped by "Try again" to refetch
  const [faqs, setFaqs] = useState(null)
  const [faqError, setFaqError] = useState(null)
  const [faqTry, setFaqTry] = useState(0)
  const [project, setProject] = useState(null)
  const [projectError, setProjectError] = useState(null)
  const [projectTry, setProjectTry] = useState(0)

  useEffect(() => {
    let cancelled = false
    apiFetch('/api/authors')
      .then((result) => !cancelled && setAuthors(result))
      .catch((err) => !cancelled && setAboutError(err.message))
    return () => {
      cancelled = true
    }
  }, [aboutTry])

  useEffect(() => {
    let cancelled = false
    apiFetch('/api/faqs')
      .then((result) => !cancelled && setFaqs(result))
      .catch((err) => !cancelled && setFaqError(err.message))
    return () => {
      cancelled = true
    }
  }, [faqTry])

  useEffect(() => {
    let cancelled = false
    apiFetch('/api/project')
      .then((result) => !cancelled && setProject(result))
      .catch((err) => !cancelled && setProjectError(err.message))
    return () => {
      cancelled = true
    }
  }, [projectTry])

  function retryProject() {
    setProject(null)
    setProjectError(null)
    setProjectTry((n) => n + 1)
  }

  function retryAbout() {
    setAuthors(null)
    setAboutError(null)
    setAboutTry((n) => n + 1)
  }

  function retryFaqs() {
    setFaqs(null)
    setFaqError(null)
    setFaqTry((n) => n + 1)
  }

  // Links like /about#data-sources: scroll there once all sections have
  // finished loading, so the FAQs appearing later don't push the target down.
  const settled = Boolean((authors || aboutError) && (faqs || faqError) && (project || projectError))
  useEffect(() => {
    if (!hash || !settled) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [hash, settled])

  return (
    <div className="about-page">
      <header className="about-header">
        <h1 className="about-title">About Iconic Stadiums</h1>
        <p className="about-lead">Meet the team behind the site, learn how it was built, and find answers to common questions.</p>
      </header>

      <section aria-labelledby="team-heading" className="mb-5">
        <h2 id="team-heading" className="about-section-title">The Team</h2>
        {aboutError ? (
          <LoadError message={aboutError} onRetry={retryAbout} />
        ) : !authors ? (
          <Loading label="Loading the team..." />
        ) : authors.length === 0 ? (
          <p className="text-body-secondary">Team details have not been added yet.</p>
        ) : (
          <div className="row g-4">
            {authors.map((author) => (
              <TeamCard key={author._id} author={author} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="project-heading" className="project-card mb-5">
        <h2 id="project-heading" className="about-section-title">About the Project</h2>
        {projectError ? (
          <LoadError message={projectError} onRetry={retryProject} />
        ) : !project ? (
          <Loading label="Loading project info..." />
        ) : (
          <>
            {project.course && <p className="project-card__course">{project.course}</p>}
            {project.summary && <p className="mb-3">{project.summary}</p>}
            {project.tools?.length > 0 && (
              <>
                <h3 className="team-card__label">Built with</h3>
                <ul className="chip-list mb-0">
                  {project.tools.map((tool) => (
                    <li key={tool} className="chip chip--dark">{tool}</li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="faq-heading" className="mb-5">
        <h2 id="faq-heading" className="about-section-title">Frequently Asked Questions</h2>
        {faqError ? (
          <LoadError message={faqError} onRetry={retryFaqs} />
        ) : !faqs ? (
          <Loading label="Loading questions..." />
        ) : faqs.length === 0 ? (
          <p className="text-body-secondary">No questions have been added yet.</p>
        ) : (
          <Accordion
            defaultOpen={faqs[0]._id}
            items={faqs.map((faq) => ({ id: faq._id, title: faq.question, body: faq.answer }))}
          />
        )}
      </section>

      {project?.sources?.length > 0 && (
        <section id="data-sources" aria-labelledby="sources-heading" className="sources mb-4">
          <h2 id="sources-heading" className="about-section-title">Data Sources</h2>
          <p className="sources__intro">
            Stadium facts and photos come from these sources. Descriptions are written in our own words.
          </p>
          <div className="row g-3 justify-content-center">
            {project.sources.map((source) => (
              <div className="col-md-6 col-lg-4" key={source.url}>
                <a className="source-card" href={source.url} target="_blank" rel="noopener noreferrer">
                  <span className="source-card__site">{siteName(source.url)}</span>
                  <span className="source-card__label">
                    {source.label}
                    <span className="source-card__arrow" aria-hidden="true"> ↗</span>
                  </span>
                  {source.usedFor && <span className="source-card__used">{source.usedFor}</span>}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
