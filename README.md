# ProMan – Your property manager

Rent manager for rental buildings (Malayalam and English): properties with photo and location, rooms, tenants, advance, rent paid / due, KSEB number, water and electricity, occupants with ID photos, WhatsApp reminders with all pending dues.

Open: https://sharifmech-lo.github.io/proman/

- iPhone (Safari): Share → **Add to Home Screen**
- Android (Chrome): **Install app**

Data is saved in Firebase (project `listout-c95a3`, collection `proman/{uid}`), readable only by the same sign-in. Login: mobile number + password (kept as 91XXXXXXXXXX@phone.proman.app in Firebase Auth). The same number and password open the same data, photos included, on any phone or computer. A phone used before passwords came keeps its data: "Set password" links that same account.
