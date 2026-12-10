export const sectionTypes = {
  about: 'About the Event',
  schedule: 'Event Schedule',
  speakers: 'Speakers / Guests',
  sponsors: 'Sponsors',
  venue: 'Venue Details',
  faq: 'FAQs',
  contact: 'Contact Information',
};

export const fieldTypes = {
  text: 'Short text',
  textarea: 'Long text',
  email: 'Email',
  phone: 'Phone',
  number: 'Number',
  select: 'Dropdown',
  radio: 'Radio',
  checkbox: 'Checkbox',
  date: 'Date',
};

export const choiceTypes = ['select', 'radio', 'checkbox'];
export const registrationLimits = { ticketCategories: 20, questions: 40, choices: 30 };
export const fonts = { sans: 'Sans serif', serif: 'Serif', mono: 'Monospace' };
export const layouts = { editorial: 'Editorial', centered: 'Centered' };

export function registrationAvailability(event, now = new Date()) {
  const remaining = Math.max(0, event.limit - event.registrationCount);
  if (event.status === 'cancelled') return { open: false, message: 'This event has been cancelled.', remaining };
  if (event.registrationClosed) return { open: false, message: 'Registrations are closed.', remaining };
  if (now < new Date(event.registrationStart)) return { open: false, message: 'Registration has not opened yet.', remaining };
  if (now >= new Date(event.registrationEnd)) return { open: false, message: 'The registration period has ended.', remaining };
  if (!remaining || !event.tickets.some((ticket) => ticket.quantity > ticket.booked)) {
    return { open: false, message: 'This event is sold out.', remaining };
  }
  return { open: true, message: 'Registration is open.', remaining };
}
