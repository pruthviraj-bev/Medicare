// Where each role lands after login, and which links appear in their menu.
// Person B and C: add your links to the right role below (one line each),
// then add the matching <Route> in App.jsx.
export const roleHome = {
  manager: '/manager',
  doctor: '/doctor',
  caregiver: '/caregiver/due',
};

export const navByRole = {
  caregiver: [
    { to: '/caregiver/due', label: 'Due now' },
    { to: '/caregiver/today', label: 'Today' },
  ],
  manager: [
    { to: '/manager', label: 'Dashboard' },
    // Person B: { to: '/manager/residents', label: 'Residents' },
    // Person B: { to: '/manager/staff', label: 'Staff' },
    // Person C: { to: '/manager/medicines', label: 'Medicines' },
  ],
  doctor: [
    { to: '/doctor', label: 'Home' },
    // Person B: { to: '/doctor/residents', label: 'Residents' },
    // Person C: { to: '/doctor/prescribe', label: 'Prescribe' },
  ],
};
