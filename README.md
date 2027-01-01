# ExcelScope - Excel Data Explorer

A modern web application for analyzing Excel spreadsheets directly in the browser.

ExcelScope helps users explore spreadsheet data by providing column-level insights, unique value statistics, frequency distributions, and interactive filtering capabilities—all without uploading data to any server.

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
* Vite and Vitest
* CSS

## Getting Started

### Prerequisites

* Node.js 22.12 or newer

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

### Tests

```bash
npm test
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

ExcelScope processes all files locally within the browser.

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
