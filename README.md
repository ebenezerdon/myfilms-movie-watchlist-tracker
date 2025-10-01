# MyFilms — Movie Watchlist Tracker

MyFilms is a refined, responsive watchlist web app to track movies, update statuses, rate films and add quick reviews. The app stores your data in the browser so your list stays intact on page reloads.

This project was built by [Teda.dev](https://teda.dev), the simplest AI app builder for regular people. The app was scaffolded with a focus on accessibility, performance and a delightful user experience.

Features
- Add movies with title, year, status (To Watch, Watching, Watched, Dropped), star rating and a short review.
- Edit or delete entries, change status quickly from each card.
- Filter by status and rating, search by title or review, and sort by recent, rating or title.
- Import and export JSON lists for backup or transfer.
- Local storage persistence so your list survives reloads.

How to use
1. Open index.html in a modern browser.
2. Click Add Movie to create a new watchlist item.
3. Use filters on the left or the search field to find movies quickly.
4. Use Export/Import to share or backup your list.

Developer notes
- Built with HTML5, Tailwind CSS (Play CDN) and jQuery 3.7.1.
- Scripts are modular: scripts/helpers.js (storage and utilities), scripts/ui.js (UI rendering and events) and scripts/main.js (bootstrap).
- All changes persist to localStorage under the key movieWatchlist.v1.

Accessibility
- Keyboard navigable and screen-reader friendly controls.
- Prefers-reduced-motion respected. Clear focus styles and semantic markup.

License
MIT
