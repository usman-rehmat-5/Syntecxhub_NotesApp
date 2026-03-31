import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

const STORAGE_KEY = 'notes-app-items'

const filterOptions = [
  { id: 'all', label: 'All Notes' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'recent', label: 'Recent' },
]

function getTimestamp() {
  return Date.now()
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function normalizeNotes(savedNotes) {
  if (!Array.isArray(savedNotes)) {
    return []
  }

  return savedNotes.map((note) => {
    const now = Date.now()

    return {
      id: note.id ?? crypto.randomUUID(),
      title: note.title ?? 'Untitled note',
      content: note.content ?? note.text ?? '',
      category: note.category ?? 'Personal',
      createdAt: note.createdAt ?? now,
      updatedAt: note.updatedAt ?? note.createdAt ?? now,
      pinned: Boolean(note.pinned),
    }
  })
}

function emptyDraft() {
  return {
    title: '',
    content: '',
    category: 'Personal',
  }
}

export default function App() {
  const [notes, setNotes] = useState(() => {
    const savedNotes = localStorage.getItem(STORAGE_KEY)

    if (!savedNotes) {
      return []
    }

    try {
      return normalizeNotes(JSON.parse(savedNotes))
    } catch {
      return []
    }
  })
  const [draft, setDraft] = useState(emptyDraft)
  const [editingId, setEditingId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [currentTime, setCurrentTime] = useState(() => getTimestamp())
  const titleRef = useRef(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
  }, [notes])

  useEffect(() => {
    titleRef.current?.focus()
  }, [editingId])

  const sortedNotes = useMemo(
    () =>
      [...notes].sort((a, b) => {
        if (a.pinned !== b.pinned) {
          return Number(b.pinned) - Number(a.pinned)
        }

        return b.updatedAt - a.updatedAt
      }),
    [notes],
  )

  const filteredNotes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()

    return sortedNotes.filter((note) => {
      const matchesSearch =
        term.length === 0 ||
        note.title.toLowerCase().includes(term) ||
        note.content.toLowerCase().includes(term) ||
        note.category.toLowerCase().includes(term)

      if (!matchesSearch) {
        return false
      }

      if (activeFilter === 'pinned') {
        return note.pinned
      }

      if (activeFilter === 'recent') {
        return currentTime - note.updatedAt < 1000 * 60 * 60 * 24
      }

      return true
    })
  }, [activeFilter, currentTime, searchTerm, sortedNotes])

  const pinnedCount = notes.filter((note) => note.pinned).length
  const categoriesCount = new Set(notes.map((note) => note.category)).size

  function updateDraft(field, value) {
    setDraft((currentDraft) => ({ ...currentDraft, [field]: value }))
  }

  function resetDraft() {
    setDraft(emptyDraft())
    setEditingId(null)
  }

  function handleSubmit(event) {
    event.preventDefault()

    const title = draft.title.trim()
    const content = draft.content.trim()

    if (!title && !content) {
      titleRef.current?.focus()
      return
    }

    const preparedNote = {
      title: title || 'Untitled note',
      content,
      category: draft.category.trim() || 'Personal',
      updatedAt: getTimestamp(),
    }

    if (editingId) {
      setNotes((currentNotes) =>
        currentNotes.map((note) =>
          note.id === editingId ? { ...note, ...preparedNote } : note,
        ),
      )
    } else {
      const now = getTimestamp()
      setNotes((currentNotes) => [
        {
          id: crypto.randomUUID(),
          ...preparedNote,
          createdAt: now,
          updatedAt: now,
          pinned: false,
        },
        ...currentNotes,
      ])
    }

    resetDraft()
  }

  function handleEdit(note) {
    setEditingId(note.id)
    setDraft({
      title: note.title,
      content: note.content,
      category: note.category,
    })
  }

  function handleDelete(id) {
    setNotes((currentNotes) => currentNotes.filter((note) => note.id !== id))

    if (editingId === id) {
      resetDraft()
      titleRef.current?.focus()
    }
  }

  function handleTogglePin(id) {
    setNotes((currentNotes) =>
        currentNotes.map((note) =>
        note.id === id ? { ...note, pinned: !note.pinned, updatedAt: getTimestamp() } : note,
      ),
    )
  }

  function handleClearAll() {
    if (notes.length === 0) {
      return
    }

    const shouldClear = window.confirm('Delete all notes? This cannot be undone.')
    if (!shouldClear) {
      return
    }

    setNotes([])
    resetDraft()
    setSearchTerm('')
    setActiveFilter('all')
  }

  function handleFilterChange(filterId) {
    setActiveFilter(filterId)

    if (filterId === 'recent') {
      setCurrentTime(getTimestamp())
    }
  }

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Smart Notes</p>
          <h1>Your ideas, tasks, and reminders in one clean space.</h1>
          <p className="hero-text">
            Write quick notes, pin important ideas, search instantly, and keep everything safe
            even after refreshing the browser.
          </p>
        </div>

        <div className="stats-grid">
          <article className="stat-card">
            <span>Total</span>
            <strong>{notes.length}</strong>
          </article>
          <article className="stat-card">
            <span>Pinned</span>
            <strong>{pinnedCount}</strong>
          </article>
          <article className="stat-card">
            <span>Categories</span>
            <strong>{categoriesCount}</strong>
          </article>
        </div>
      </section>

      <section className="workspace-panel">
        <form className="composer-card" onSubmit={handleSubmit}>
          <div className="section-heading">
            <h2>{editingId ? 'Edit note' : 'Create a note'}</h2>
            <p>{editingId ? 'Update your note and save changes.' : 'Capture something useful.'}</p>
          </div>

          <input
            ref={titleRef}
            type="text"
            value={draft.title}
            onChange={(event) => updateDraft('title', event.target.value)}
            placeholder="Note title"
          />

          <input
            type="text"
            value={draft.category}
            onChange={(event) => updateDraft('category', event.target.value)}
            placeholder="Category e.g. Work, Study, Personal"
          />

          <textarea
            rows="6"
            value={draft.content}
            onChange={(event) => updateDraft('content', event.target.value)}
            placeholder="Write your note details here..."
          />

          <div className="form-actions">
            <button type="submit" className="primary-button">
              {editingId ? 'Save Changes' : 'Add Note'}
            </button>

            {editingId && (
              <button type="button" className="secondary-button" onClick={resetDraft}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="notes-card">
          <div className="notes-toolbar">
            <div className="section-heading">
              <h2>My notes</h2>
              <p>{filteredNotes.length} visible notes</p>
            </div>

            <button type="button" className="danger-button" onClick={handleClearAll}>
              Clear All
            </button>
          </div>

          <div className="controls-row">
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search title, content, category..."
              className="search-input"
            />

            <div className="filter-row">
              {filterOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={activeFilter === option.id ? 'filter-pill active' : 'filter-pill'}
                  onClick={() => handleFilterChange(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="notes-list">
            {filteredNotes.length === 0 ? (
              <div className="empty-state">
                <h3>No notes found</h3>
                <p>Try a new search, change the filter, or add your first note.</p>
              </div>
            ) : (
              filteredNotes.map((note) => (
                <article key={note.id} className="note-card">
                  <div className="note-header">
                    <div>
                      <div className="badge-row">
                        {note.pinned && <span className="pin-badge">Pinned</span>}
                        <span className="category-badge">{note.category}</span>
                      </div>
                      <h3>{note.title}</h3>
                    </div>

                    <time dateTime={new Date(note.updatedAt).toISOString()}>
                      {formatDateTime(note.updatedAt)}
                    </time>
                  </div>

                  <p>{note.content || 'No extra details added for this note.'}</p>

                  <div className="note-actions">
                    <button type="button" onClick={() => handleTogglePin(note.id)}>
                      {note.pinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button type="button" onClick={() => handleEdit(note)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="danger-button subtle"
                      onClick={() => handleDelete(note.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </section>
    </main>
  )
}
