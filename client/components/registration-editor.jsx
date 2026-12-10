export function TicketEditor({ tickets, onChange, maximum, disabled }) {
  function update(id, changes) {
    onChange(tickets.map((ticket) => ticket.id === id ? { ...ticket, ...changes } : ticket));
  }

  return (
    <fieldset className="collection" disabled={disabled}>
      <legend>Ticket categories</legend>
      {tickets.map((ticket, index) => (
        <fieldset className="collection-item" key={ticket.id}>
          <legend>Ticket {index + 1}</legend>
          <div className="form-grid">
            <label>Ticket name
              <input value={ticket.name} maxLength={100} required
                onChange={(event) => update(ticket.id, { name: event.target.value })} />
            </label>
            <label>Quantity
              <input type="number" value={ticket.quantity} min={Math.max(ticket.booked || 0, 1)} max={1000000}
                required onChange={(event) => update(ticket.id, { quantity: event.target.value })} />
            </label>
          </div>
          {ticket.booked > 0 && <p>{ticket.booked} booked</p>}
          <button type="button" className="secondary" disabled={tickets.length === 1 || ticket.booked > 0}
            onClick={() => onChange(tickets.filter(({ id }) => id !== ticket.id))}>Remove ticket</button>
        </fieldset>
      ))}
      <button type="button" className="secondary" disabled={tickets.length >= maximum}
        onClick={() => onChange([...tickets, { id: crypto.randomUUID(), name: '', quantity: '1' }])}>Add ticket category</button>
    </fieldset>
  );
}

export function QuestionEditor({ questions, onChange, options, disabled }) {
  function update(id, changes) {
    onChange(questions.map((question) => question.id === id ? { ...question, ...changes } : question));
  }

  return (
    <fieldset className="collection" disabled={disabled}>
      <legend>Custom registration questions</legend>
      {questions.map((question, index) => (
        <fieldset className="collection-item" key={question.id}>
          <legend>Question {index + 1}</legend>
          <div className="form-grid">
            <label>Question label
              <input value={question.label} maxLength={100} required
                onChange={(event) => update(question.id, { label: event.target.value })} />
            </label>
            <label>Answer type
              <select value={question.type} onChange={(event) => update(question.id, { type: event.target.value })}>
                {Object.entries(options.fieldTypes).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
              </select>
            </label>
          </div>
          {options.choiceTypes.includes(question.type) && (
            <label>Answer choices (one per line)
              <textarea value={question.optionText} rows={3} required
                onChange={(event) => update(question.id, { optionText: event.target.value })} />
            </label>
          )}
          <label className="choice">
            <input type="checkbox" checked={question.required}
              onChange={(event) => update(question.id, { required: event.target.checked })} />Required
          </label>
          <button type="button" className="secondary"
            onClick={() => onChange(questions.filter(({ id }) => id !== question.id))}>Remove question</button>
        </fieldset>
      ))}
      <button type="button" className="secondary" disabled={questions.length >= options.limits.questions}
        onClick={() => onChange([...questions, {
          id: crypto.randomUUID(), label: '', type: 'text', required: false, optionText: '',
        }])}>Add question</button>
    </fieldset>
  );
}
