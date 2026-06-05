# ColumnIQ - Excel Data Explorer

A modern web application for analyzing Excel spreadsheets directly in the browser.

ColumnIQ helps users explore spreadsheet data by providing column-level insights, unique value statistics, frequency distributions, and interactive filtering capabilities—all without uploading data to any server.

## Features

* Import Excel files (`.xlsx`, `.xls`)
* Analyze columns instantly
* View unique value counts
* Search and sort values
* Interactive filtering
* Responsive user interface
* Fully client-side processing
* Privacy-first architecture

## Technology Stack

* React
* TypeScript
* SheetJS (xlsx)
* CSS

## Getting Started

### Prerequisites

* Node.js 18+
* npm 9+

### Installation

```bash
npm install
```

### Run Development Server

```bash
npm start
```

Open:

```text
http://localhost:3000
```

### Production Build

```bash
npm run build
```

## Project Structure

```text
src/
├── components/
├── hooks/
├── styles/
├── types/
├── utils/
├── App.tsx
└── index.tsx
```

## Usage

1. Launch the application.
2. Import an Excel file.
3. Browse column statistics.
4. Search and sort values.
5. Apply filters to explore data.
6. Analyze results in real time.

## Privacy & Security

ColumnIQ processes all files locally within the browser.

* No backend services
* No cloud storage
* No file uploads
* No analytics tracking

Your data never leaves your device.

## Future Enhancements

* Multi-sheet support
* Dark mode
* Data export options
* Advanced analytics
* Interactive charts
* Performance optimization for large datasets

## License

MIT License

## Author

Developed by Jayanth.

---

Built with React, TypeScript, and SheetJS.
