# ProMan – Your property partner

Rent and stay manager for rental buildings, resorts, hotels, lodges and homestays (Malayalam and English): sections Residential / Commercial / Resorts / Hotels-lodges-homestays; add a whole floor of rooms at once; agreement (yes/no, in whose name, from, months, photos, warning 30 days before it ends); responsible / point of contact and local guardian; months paid and arrears; properties with photo and location, rooms, tenants, advance, rent paid / due, KSEB number, water and electricity, occupants with ID photos, WhatsApp reminders with all pending dues.

Open: https://sharifmech-lo.github.io/proman/

- iPhone (Safari): Share → **Add to Home Screen**
- Android (Chrome): **Install app**

Data is saved in Firebase (project `listout-c95a3`, collection `proman/{uid}` with props, rooms, photos, bookings). Resorts: units, bookings (guest, ID, dates, advance, status, source), availability for dates, 14-day calendar, WhatsApp confirmation, readable only by the same sign-in. Login: mobile number + password (kept as 91XXXXXXXXXX@phone.proman.app in Firebase Auth). The same number and password open the same data, photos included, on any phone or computer. A phone used before passwords came keeps its data: "Set password" links that same account.
