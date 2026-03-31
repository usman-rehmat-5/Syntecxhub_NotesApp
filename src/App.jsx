import { useEffect, useRef, useState } from 'react'
import './App.css'

export default function App() {
  const [notes, setNotes] = useState(() => {
    const savedNotes = localStorage.getItem('notes-app-items')

    return savedNotes ? JSON.parse(savedNotes) : []
  })
  const [input, setInput] = useState('')
  const [editingId, setEditingId] = useState(null)
  const inputRef = useRef(null)

  useEffect(() => {
    localStorage.setItem('notes-app-items', JSON.stringify(notes))
  }, [notes])

  useEffect(() => {
    inputRef.current?.focus()
  }, [editingId])

  function handleSubmit(event) {
    event.preventDefault()
    if (!input.trim()) {
      inputRef.current?.focus()
      return
    }

    if (editingId) {
      setNotes((currentNotes) =>
        currentNotes.map((note) =>
          note.id === editingId ? { ...note, text: input.trim() } : note,
        ),
      )
      setEditingId(null)
    } else {
      setNotes((currentNotes) => [
        { id: crypto.randomUUID(), text: input.trim() },
        ...currentNotes,
      ])
    }

    setInput('')
  }

  function handleEdit(note) {
    setEditingId(note.id)
    setInput(note.text)
  }

  function handleDelete(id) {
    setNotes((currentNotes) => currentNotes.filter((note) => note.id !== id))

    if (editingId === id) {
      setEditingId(null)
      setInput('')
      inputRef.current?.focus()
    }
  }

  function handleCancel() {
    setEditingId(null)
    setInput('')
    inputRef.current?.focus()
  }

  return (
    <main className="app">
      <section className="notes-panel">
        <div className="notes-header">
          <p className="eyebrow">Notes App</p>
          <h1>Keep your ideas organized.</h1>
        </div>

        <form className="note-form" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Write your note here..."
          />

          <div className="form-actions">
            <button type="submit" className="primary-button">
              {editingId ? 'Update Note' : 'Add Note'}
            </button>

            {editingId && (
              <button type="button" className="plain-button" onClick={handleCancel}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <p className="notes-meta">{notes.length} saved notes</p>

        <div className="notes-list">
          {notes.length === 0 ? (
            <div className="empty-state">
              <h2>No notes yet</h2>
              <p>Your saved notes will appear here.</p>
            </div>
          ) : (
            notes.map((note) => (
              <article key={note.id} className="note-card">
                <p>{note.text}</p>

                <div className="note-actions">
                  <button type="button" onClick={() => handleEdit(note)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="delete-button"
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
    </main>
  )
}
